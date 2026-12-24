// =========================================================================
// RELAY MODULE 3: relay-connect.js
// Stripe Connect Auto-Payout, Guardian KYC, Coconala-Style Proposals,
// Live Fee/Payout Calculator, Delivery Checklist, Dispute & Admin Support
// =========================================================================

st.showProposalForm = false;
st.guardianConfirmCheck = false;
st.propForm = {
  kind: 'part',
  amount: 100000,
  inspectionDays: 14,
  title: '',
  license: '著作権譲渡（独占） / オンライン面談60分×1回',
  deliverables: ''
};

function setProposalInspectionDays(days) {
  const d = Math.min(60, Math.max(3, parseInt(days, 10) || 14));
  st.propForm.inspectionDays = d;
  const inp = document.getElementById('dp-insp-days');
  if (inp) inp.value = d;
  document.querySelectorAll('[data-insp-preset]').forEach(btn => {
    const val = Number(btn.getAttribute('data-insp-preset'));
    btn.className = val === d
      ? 'px-2.5 py-1 rounded-[3px] text-[11px] font-semibold bg-[#101D2B] text-white border border-[#101D2B]'
      : 'px-2.5 py-1 rounded-[3px] text-[11px] font-medium bg-[#F6F7F5] text-[#222C35] border border-[#DCE2DE] hover:border-[#101D2B]';
  });
}

function calcProposalNumbers(kind, rawAmt) {
  const base = Math.max(0, Math.round(Number(rawAmt || 0)));
  if (kind === 'part') {
    const fee = base > 0 ? calcPartFee(base) : 0;
    return {
      base, fee, buyerPay: base, sellerPayout: Math.max(0, base - fee),
      formulaText: '解体パーツ売買：販売金額から15%（最低¥5,000）を控除した金額が出品者へ自動送金されます。'
    };
  }
  if (kind === 'idea_buyout') {
    const fee = base > 0 ? calcIdeaFee(base) : 0;
    return {
      base, fee, buyerPay: base + fee, sellerPayout: base,
      formulaText: 'アイデア企画買取：買主企業が15%（最低¥15,000）を上乗せ負担し、出品者は本体金額を全額受取ります。'
    };
  }
  if (kind === 'idea_codev_grant') {
    const fee = base >= 1000000 ? 110000 : 55000;
    return {
      base, fee, buyerPay: base + fee, sellerPayout: base,
      formulaText: '共同開発（支援金＋手数料一括）：買主企業が成約手数料（¥55,000〜）を負担し、支援金全額が出品者へ送金されます。'
    };
  }
  const fee = base >= 1000000 ? 110000 : 55000;
  return {
    base, fee, buyerPay: fee, sellerPayout: 0,
    formulaText: '共同開発（成約手数料のみ決済）：買主企業からRELAYへの成約手数料のみを決済します。'
  };
}

// フォーカスを外さずに手取り額・手数料・買主支払総額をリアルタイム更新
function updateProposalCalcLive() {
  const kindEl = document.getElementById('dp-kind');
  const amtEl = document.getElementById('dp-amt');
  if (!kindEl || !amtEl) return;
  const kind = kindEl.value;
  const rawAmt = Number(amtEl.value) || 0;
  st.propForm.kind = kind;
  st.propForm.amount = rawAmt;

  const nums = calcProposalNumbers(kind, rawAmt);
  const bEl = document.getElementById('dp-calc-buyer');
  const fEl = document.getElementById('dp-calc-fee');
  const sEl = document.getElementById('dp-calc-seller');
  const nEl = document.getElementById('dp-calc-note');
  const lblEl = document.getElementById('dp-amt-label');
  const warnEl = document.getElementById('dp-amt-warn');

  if (bEl) bEl.textContent = '¥' + nums.buyerPay.toLocaleString();
  if (fEl) fEl.textContent = '¥' + nums.fee.toLocaleString();
  if (sEl) sEl.textContent = '¥' + nums.sellerPayout.toLocaleString();
  if (nEl) nEl.textContent = nums.formulaText;
  if (lblEl) {
    lblEl.textContent = kind === 'idea_codev_fee'
      ? '共同開発プロジェクト予算規模（円）'
      : '合意した本体金額（税込・円）';
  }
  if (warnEl) {
    if (kind === 'part' && rawAmt > 0 && rawAmt < 30000) {
      warnEl.textContent = '※解体パーツの最低取引金額は ¥30,000 です。';
      warnEl.classList.remove('hidden');
    } else {
      warnEl.classList.add('hidden');
    }
  }
}

function appendDeliverablePreset(idx) {
  const txt = DELIVERY_CHECKLIST_PRESETS[idx];
  const ta = document.getElementById('dp-deliv');
  if (!txt || !ta) return;
  const cur = ta.value.trim();
  if (cur.includes(txt)) { notify('その項目はすでに入力されています。'); return; }
  ta.value = cur ? `${cur}\n${txt}` : txt;
  st.propForm.deliverables = ta.value;
}

// --- 納品チェックリスト（引き渡し時確認用） ---
function getProposalChecklistItems(proposal) {
  const lines = String(proposal?.deliverables || '')
    .split(/[\n、]+/)
    .map(s => s.replace(/^[・\-•\d.)\s]+/, '').trim())
    .filter(s => s.length >= 2);
  const base = lines.length ? lines : ['合意したデータ・ファイル一式の引き渡し完了'];
  const standardChecks = [
    '旧顧客の個人情報・機密キーが残っていないことを確認済',
    '権利形態・引き継ぎサポート条件の双方確認完了'
  ];
  const merged = [...base];
  standardChecks.forEach(sc => {
    if (!merged.some(m => m.includes('個人情報') && sc.includes('個人情報'))) {
      if (!merged.includes(sc)) merged.push(sc);
    }
  });
  return merged.slice(0, 8);
}

function loadChecklistState(proposalId) {
  try {
    const raw = JSON.parse(localStorage.getItem(CHECKLIST_STORAGE_PREFIX + proposalId) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch (_) { return {}; }
}

function toggleDeliveryCheck(proposalId, itemIdx, checked) {
  const state = loadChecklistState(proposalId);
  state[String(itemIdx)] = Boolean(checked);
  try { localStorage.setItem(CHECKLIST_STORAGE_PREFIX + proposalId, JSON.stringify(state)); } catch (_) {}
  const cntEl = document.getElementById(`chk-prog-${proposalId}`);
  if (cntEl) {
    const boxes = document.querySelectorAll(`[data-chk-prop="${proposalId}"]`);
    const done = Array.from(boxes).filter(b => b.checked).length;
    cntEl.textContent = `${done} / ${boxes.length} 確認済`;
  }
}

async function shareChecklistToChat(proposalId, offerId) {
  if (!sb || !st.user) return;
  const props = st.proposalsByOffer[offerId] || [];
  const p = props.find(x => x.id === proposalId);
  if (!p) return;
  const items = getProposalChecklistItems(p);
  const state = loadChecklistState(proposalId);
  const lines = items.map((label, idx) => `${state[String(idx)] ? '☑' : '☐'} ${label}`);
  const doneCnt = items.filter((_, idx) => Boolean(state[String(idx)])).length;

  const of = st.offers.find(x => x.id === offerId);
  const role = isAdmin() ? 'admin' : (of?.buyer_id === st.user.id ? 'buyer' : 'seller');
  const name = isAdmin()
    ? 'RELAY運営事務局（マイスト）'
    : (st.profile?.company_name ? `${st.profile.company_name}（${st.profile.display_name || '担当'}）` : (st.profile?.display_name || 'RELAY会員'));

  const body = `【納品・引き渡しチェックリスト確認報告（${doneCnt}/${items.length}完了）】\n${lines.join('\n')}`;
  const { error } = await sb.from('offer_messages').insert({
    offer_id: offerId,
    sender_id: st.user.id,
    sender_name: name,
    sender_role: role,
    body
  });
  if (error) { notify('共有エラー: ' + error.message); return; }
  await loadDealMsgs(offerId);
  notify('納品チェックリストの確認状況をチャットへ共有しました！');
  renderMain();
  scrollDealChatToBottom();
}

async function contactAdminSupportForDeal(proposalId, offerId) {
  const of = st.offers.find(x => x.id === offerId);
  const title = findOfferTitle(of);
  const msg = prompt(
    '【運営サポートへ相談・通報】\nトラブル内容や確認したい事項をご入力ください（入力すると取引ルームに運営宛て記録を残し、メール窓口も案内します）：'
  );
  if (!msg || !msg.trim()) return;
  if (sb && st.user) {
    const role = isAdmin() ? 'admin' : (of?.buyer_id === st.user.id ? 'buyer' : 'seller');
    const name = st.profile?.company_name || st.profile?.display_name || 'RELAY会員';
    await sb.from('offer_messages').insert({
      offer_id: offerId,
      sender_id: st.user.id,
      sender_name: name,
      sender_role: role,
      body: `【運営サポート確認依頼（マイスト株式会社 RELAY事務局宛）】\n対象案件：${title}\n提案ID：${proposalId}\n相談内容：${msg.trim()}`
    });
    await loadDealMsgs(offerId);
    renderMain();
    scrollDealChatToBottom();
  }
  const mailSubject = encodeURIComponent(`[RELAY取引サポート] ${title} (${offerId.slice(0, 8)})`);
  const mailBody = encodeURIComponent(`取引ID: ${offerId}\n提案ID: ${proposalId}\n案件名: ${title}\n\n【ご相談内容】\n${msg.trim()}\n`);
  if (confirm(`チャットへ運営宛ての記録を残しました。\n続けてメールソフトで事務局（${SUPPORT_EMAIL}）へ直接メール送信画面を開きますか？`)) {
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${mailSubject}&body=${mailBody}`;
  } else {
    notify(`チャットへ運営サポート宛ての相談を記録しました（メール窓口：${SUPPORT_EMAIL}）。`);
  }
}

async function syncStripeConnectStatus(silent = true) {
  if (!sb || !st.user) return;
  try {
    const { data } = await sb.functions.invoke('stripe-connect', { body: { action: 'status' } });
    if (data && !data.error && st.profile) {
      st.profile.stripe_onboarding_complete = Boolean(data.detailsSubmitted);
      st.profile.stripe_payouts_enabled = Boolean(data.payoutsEnabled);
      if (data.accountId) st.profile.stripe_account_id = data.accountId;
      if (!silent) notify(data.payoutsEnabled ? '✓ 本人確認・自動振込口座が有効です！' : '本人確認情報を同期しました（審査中または未入力項目があります）。');
      renderAll();
    }
  } catch (_) {}
}

async function startStripeOnboarding(returnSec = 'seller', openDashboard = false) {
  if (!sb || !st.user) { notify('ログインが必要です。'); return; }
  const isMinorUser = Boolean(st.profile?.is_minor);
  if (isMinorUser && !st.profile?.guardian_kyc_confirmed && !st.guardianConfirmCheck) {
    notify('18歳未満の方は、先に「親権者（保護者）同席・保護者名義での本人確認」チェックを入れてください。');
    return;
  }
  notify('Stripe Connect の専用手続き画面を準備しています...');
  try {
    const { data, error } = await sb.functions.invoke('stripe-connect', {
      body: {
        action: 'onboard',
        guardianConfirmed: isMinorUser ? true : false,
        returnSec,
        openDashboard
      }
    });
    const errMsg = data?.error || error?.message;
    if (errMsg) { notify('Stripe連携エラー: ' + errMsg); return; }
    if (data?.url) window.location.href = data.url;
  } catch (err) {
    notify('通信エラー: ' + (err.message || err));
  }
}

async function loadProposalsForActiveDeal() {
  if (!sb || !st.user || !st.activeDealId) return;
  const { data } = await sb
    .from('deal_proposals')
    .select('*')
    .eq('offer_id', st.activeDealId)
    .order('created_at', { ascending: false });
  if (Array.isArray(data)) st.proposalsByOffer[st.activeDealId] = data;
}

async function submitDealProposal(e, offerId) {
  e.preventDefault();
  if (st.busy || !sb || !st.user) return;
  const of = st.offers.find(x => x.id === offerId);
  if (!of) return;

  if (of.requires_parental_consent && of.status === 'awaiting_parental_consent') {
    notify('事務局による親権者同意書の確認完了後に提案カードを送信できます。');
    return;
  }

  const kind = document.getElementById('dp-kind').value;
  const rawAmt = parseInt(document.getElementById('dp-amt').value, 10) || 0;
  if (kind === 'part' && rawAmt < 30000) {
    notify('解体パーツの最低取引金額は ¥30,000 です。');
    return;
  }
  if (rawAmt < 10000) {
    notify('金額は ¥10,000 以上で入力してください。');
    return;
  }
  const nums = calcProposalNumbers(kind, rawAmt);
  if (nums.sellerPayout > 0 && !st.profile?.stripe_onboarding_complete && !isAdmin()) {
    notify('提案カードを送信するには、先に「売上受取・本人確認（Stripe Connect）」を完了してください。');
    return;
  }

  const inspDays = parseInt(document.getElementById('dp-insp-days')?.value, 10) || 14;
  if (inspDays < 3 || inspDays > 60) {
    notify('検収期間は 3日〜60日 の間で設定してください（長期案件は提案カードを分割してご利用ください）。');
    return;
  }
  const title = document.getElementById('dp-title').value.trim();
  const rawLicense = stripInspectionTag(document.getElementById('dp-license').value.trim());
  const licenseWithDays = `【検収期間：${inspDays}日間】 ${rawLicense}`;
  const deliverables = document.getElementById('dp-deliv').value.trim();

  st.busy = true;
  try {
    const { error } = await sb.from('deal_proposals').insert({
      offer_id: offerId,
      seller_id: of.seller_id,
      buyer_id: of.buyer_id,
      deal_kind: kind,
      title,
      license_terms: licenseWithDays,
      deliverables,
      base_amount_yen: nums.base,
      platform_fee_yen: nums.fee,
      buyer_pay_yen: nums.buyerPay,
      seller_payout_yen: nums.sellerPayout,
      status: 'proposed'
    });
    if (error) throw error;

    await sb.from('offer_messages').insert({
      offer_id: offerId,
      sender_id: st.user.id,
      sender_name: st.profile?.display_name || '出品者',
      sender_role: 'seller',
      body: `【取引条件・お見積り提案を送信しました】\n・提案名：${title}\n・買主様お支払総額：¥${nums.buyerPay.toLocaleString()}（税込）\n・検収期間：納品報告から ${inspDays}日間\n・権利／引き継ぎ条件：${rawLicense}\n画面上部の提案カードより内容をご確認のうえ、決済へお進みください。`
    });

    st.showProposalForm = false;
    await Promise.all([loadProposalsForActiveDeal(), loadDealMsgs(offerId)]);
    notify('取引提案カードを送信しました！');
    renderAll();
    scrollDealChatToBottom();
  } catch (err) {
    notify('提案作成エラー: ' + (err.message || err));
  } finally {
    st.busy = false;
  }
}

async function payDealProposal(proposalId) {
  if (!sb || !st.user) return;
  notify('Stripe決済ページを生成しています...');
  try {
    const { data, error } = await sb.functions.invoke('stripe-connect', {
      body: { action: 'checkout', proposalId }
    });
    const errMsg = data?.error || error?.message;
    if (errMsg) { notify('決済開始エラー: ' + errMsg); return; }
    if (data?.url) window.location.href = data.url;
  } catch (err) {
    notify('通信エラー: ' + (err.message || err));
  }
}

async function markProposalDelivered(proposalId, offerId) {
  const props = st.proposalsByOffer[offerId] || [];
  const prop = props.find(x => x.id === proposalId);
  const days = getProposalInspectionDays(prop);
  if (!sb || !st.user || !confirm(`データの引き渡し（または合意した納品）を完了として報告し、合意済みの検収期間（${days}日間）カウントを開始しますか？`)) return;
  const now = new Date();
  const due = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const { error } = await sb
    .from('deal_proposals')
    .update({
      status: 'delivered',
      delivered_at: now.toISOString(),
      inspection_due_at: due.toISOString(),
      updated_at: now.toISOString()
    })
    .eq('id', proposalId);
  if (error) { notify('更新エラー: ' + error.message); return; }

  await sb.from('offer_messages').insert({
    offer_id: offerId,
    sender_id: st.user.id,
    sender_name: st.profile?.display_name || '出品者',
    sender_role: 'seller',
    body: `【正式な納品完了のご報告】\n納品手続きを完了いたしました。合意した検収期間（${days}日間・期限：${due.toLocaleDateString('ja-JP')}）までにチェックリストで内容をご確認のうえ、問題なければ上部カードの「検収OK（売上送金を実行）」ボタンを押してください。`
  });
  await Promise.all([loadProposalsForActiveDeal(), loadDealMsgs(offerId)]);
  notify(`正式納品を報告しました（${days}日間の検収期間を開始）。`);
  renderAll();
  scrollDealChatToBottom();
}

async function disputeProposal(proposalId, offerId) {
  const reason = prompt('事前説明と著しく異なる重大欠陥の内容（主要ファイル欠損・起動不能・約束物未納など）を具体的に入力してください：');
  if (!reason || !reason.trim() || !sb) return;
  const { error } = await sb
    .from('deal_proposals')
    .update({ status: 'disputed', dispute_reason: reason.trim(), updated_at: new Date().toISOString() })
    .eq('id', proposalId);
  if (error) { notify('エラー: ' + error.message); return; }
  await sb.from('offer_messages').insert({
    offer_id: offerId,
    sender_id: st.user.id,
    sender_name: st.profile?.company_name || st.profile?.display_name || '買主',
    sender_role: 'buyer',
    body: `【検収ストップ・異議申し立て】\n自動送金を一時停止し、マイスト株式会社 RELAY運営事務局へ確認を依頼しました。\n理由：${reason.trim()}`
  });
  await Promise.all([loadProposalsForActiveDeal(), loadDealMsgs(offerId)]);
  notify('自動送金を一時停止し、事務局確認モードへ切り替えました。');
  renderAll();
  scrollDealChatToBottom();
}

async function releaseProposalPayout(proposalId, offerId) {
  if (!sb || !st.user || !confirm('検収完了として確定し、出品者への売上自動送金を実行しますか？（実行後の取り消しはできません）')) return;
  notify('検収完了およびStripe自動送金を実行しています...');
  try {
    const { data, error } = await sb.functions.invoke('stripe-connect', {
      body: { action: 'release', proposalId }
    });
    const errMsg = data?.error || error?.message;
    if (errMsg) { notify('送金エラー: ' + errMsg); return; }
    await Promise.all([loadUserBundle(), loadProposalsForActiveDeal(), loadDealMsgs(offerId)]);
    notify('✓ 検収完了・出品者口座への自動送金が完了しました！');
    renderAll();
    scrollDealChatToBottom();
  } catch (err) {
    notify('通信エラー: ' + (err.message || err));
  }
}

async function cancelProposal(proposalId, offerId) {
  if (!sb || !confirm('この決済前の提案カードを取り下げますか？')) return;
  await sb.from('deal_proposals').update({ status: 'cancelled' }).eq('id', proposalId);
  await loadProposalsForActiveDeal();
  notify('提案を取り下げました。');
  renderAll();
}

function renderConnectKycCard(returnSec = 'seller') {
  if (!st.user) return '';
  const p = st.profile || {};
  const ready = Boolean(p.stripe_payouts_enabled);
  const submitted = Boolean(p.stripe_onboarding_complete);
  const isMinorUser = Boolean(p.is_minor);

  return `
    <div class="r-card p-4 sm:p-5 mb-5 border-l-4 ${ready ? 'border-l-[#1C8A68]' : 'border-l-[#D69B4B]'} space-y-3 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span class="px-2 py-0.5 ${ready ? 'bg-[#1C8A68]' : 'bg-[#101D2B]'} text-white f-mono text-[10px] font-semibold rounded-[2px]">STRIPE CONNECT 自動送金</span>
          <strong class="text-sm text-[#101D2B]">売上受取口座・本人確認ステータス：${ready ? '<span class="text-[#1C8A68]">✓ 有効（自動振込OK）</span>' : submitted ? '<span class="text-[#8A5A14]">Stripe審査確認中</span>' : '<span class="text-[#A63A3A]">未設定（取引提案前に設定が必要）</span>'}</strong>
        </div>
        <div class="flex flex-wrap gap-1.5">
          ${p.stripe_account_id ? `<button type="button" onclick="syncStripeConnectStatus(false)" class="px-2.5 py-1.5 r-btn-outline">状態を更新</button>` : ''}
          ${submitted ? `<button type="button" onclick="startStripeOnboarding('${returnSec}', true)" class="px-3 py-1.5 r-btn-outline">Stripe売上管理画面 ↗</button>` : ''}
          <button type="button" onclick="startStripeOnboarding('${returnSec}', false)" class="px-3.5 py-1.5 r-btn-primary font-semibold">${submitted ? '登録情報を確認・修正' : '本人確認・受取口座を登録する →'}</button>
        </div>
      </div>

      ${isMinorUser && !p.guardian_kyc_confirmed ? `
        <div class="p-3.5 bg-[#FDF7EC] border border-[#E5C896] rounded-[5px] space-y-2 text-[#222C35]">
          <div class="font-bold text-[#8A5A14]">【重要】18歳未満の出品者は「親権者（保護者）の身分証・口座」で本人確認を行います</div>
          <p class="leading-relaxed">Stripeの規約により、18歳未満の方が売上金を銀行口座で受け取るには<strong>親権者（法定代理人）が受取アカウントの所有者（代表者）となる必要</strong>があります。遷移先のStripe画面では、お子様の生年月日ではなく<strong>保護者ご本人の氏名・生年月日・住所・身分証（運転免許証／マイナンバーカード等）・保護者名義の銀行口座</strong>を保護者の方と一緒に入力してください。</p>
          <label class="flex items-start gap-2 pt-1 font-semibold text-[#101D2B] cursor-pointer">
            <input type="checkbox" ${st.guardianConfirmCheck ? 'checked' : ''} onchange="st.guardianConfirmCheck=this.checked" class="mt-0.5"/>
            <span>親権者（保護者）が同席しており、保護者ご本人の本人確認書類と銀行口座で登録することを確認しました</span>
          </label>
        </div>
      ` : ''}

      <div class="flex flex-wrap items-center gap-3 text-[11px] text-[#55626E]">
        <span>本人フラグ：${isMinorUser ? '<strong>18歳未満（保護者本人確認対象）</strong>' : '18歳以上 / 法人'}</span>
        <button type="button" onclick="sb.from('profiles').update({is_minor:${!isMinorUser}}).eq('id',st.user.id).then(()=>loadUserBundle()).then(()=>renderAll())" class="underline hover:text-[#101D2B]">${isMinorUser ? '18歳以上へ変更する' : '18歳未満（保護者確認）に切り替える'}</button>
        <button type="button" onclick="openLegal('terms')" class="underline hover:text-[#101D2B]">利用規約第7条（代理受領・自動送金）を確認</button>
      </div>
    </div>`;
}

function renderProposalWorkspace(active) {
  if (!active || !st.user) return '';
  const isSeller = active.seller_id === st.user.id;
  const isBuyer = active.buyer_id === st.user.id;
  const lockedMinor = active.requires_parental_consent && active.status === 'awaiting_parental_consent';
  const list = (st.proposalsByOffer[active.id] || []).filter(p => p.status !== 'cancelled');
  const defaultKind = active.target_type === 'idea' ? 'idea_buyout' : 'part';
  if (!st.propForm.title) st.propForm.title = findOfferTitle(active);
  const preview = calcProposalNumbers(st.propForm.kind || defaultKind, st.propForm.amount || active.proposed_amount_yen || 100000);

  const statusBadge = s => ({
    proposed: '<span class="px-2 py-0.5 r-badge-gold font-bold">買主の決済待ち</span>',
    awaiting_bank_transfer: '<span class="px-2 py-0.5 r-badge-gold font-bold">銀行振込の着金待ち</span>',
    paid: '<span class="px-2 py-0.5 bg-[#101D2B] text-white rounded-[2px] font-bold">入金済・出品者の納品待ち</span>',
    delivered: '<span class="px-2 py-0.5 bg-[#1C8A68] text-white rounded-[2px] font-bold">納品済・買主の検収中</span>',
    disputed: '<span class="px-2 py-0.5 bg-[#A63A3A] text-white rounded-[2px] font-bold">検収一時停止・事務局確認中</span>',
    transferred: '<span class="px-2 py-0.5 bg-[#1C8A68] text-white rounded-[2px] font-bold">✓ 検収完了・自動送金済</span>',
    refunded: '<span class="px-2 py-0.5 r-badge-sample font-bold">返金済</span>'
  }[s] || esc(s));

  return `
    <div id="connect-deal-workspace" class="p-4 sm:p-5 bg-[#EEF5F2]/70 border-b border-[#DCE2DE] space-y-3 text-xs">
      ${isSeller && !st.profile?.stripe_onboarding_complete ? renderConnectKycCard('deals') : ''}

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span class="f-mono text-[10px] text-[#1C8A68] font-bold">AUTO ESCROW &amp; PAYOUT</span>
          <h3 class="font-bold text-sm text-[#101D2B]">取引条件の提案・自動決済・検収パネル</h3>
        </div>
        ${(isSeller || isAdmin()) && !lockedMinor ? `
          <button type="button" onclick="st.showProposalForm=!st.showProposalForm;st.propForm.kind='${defaultKind}';st.propForm.amount=${Number(active.proposed_amount_yen)||100000};st.propForm.title=findOfferTitle(st.offers.find(o=>o.id==='${active.id}'));renderMain()" class="px-3.5 py-2 r-btn-primary font-semibold">
            ${st.showProposalForm ? '閉じる ✕' : '＋ 取引条件・お見積りを提案する'}
          </button>` : ''}
      </div>

      ${st.showProposalForm ? `
        <form onsubmit="submitDealProposal(event, '${active.id}')" class="p-4 bg-white border-2 border-[#101D2B] rounded-[6px] space-y-3">
          <div class="font-bold text-sm text-[#101D2B] border-b border-[#DCE2DE] pb-2">新しい取引提案カードを作成（手取り額リアルタイム自動計算）</div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block font-semibold mb-1">取引区分（手数料自動計算）</label>
              <select id="dp-kind" onchange="updateProposalCalcLive()" class="w-full px-2.5 py-2 r-input bg-white">
                <option value="part" ${st.propForm.kind==='part'?'selected':''}>解体パーツ売買（最低¥30,000・出品者15%控除）</option>
                <option value="idea_buyout" ${st.propForm.kind==='idea_buyout'?'selected':''}>アイデア企画買取（出品者全額受取・買主15%負担）</option>
                <option value="idea_codev_grant" ${st.propForm.kind==='idea_codev_grant'?'selected':''}>共同開発：初回支援金＋成約手数料を一括決済</option>
                <option value="idea_codev_fee" ${st.propForm.kind==='idea_codev_fee'?'selected':''}>共同開発：企業側の成約手数料のみ決済（¥55,000〜）</option>
              </select>
            </div>
            <div>
              <label id="dp-amt-label" class="block font-semibold mb-1">${st.propForm.kind==='idea_codev_fee'?'共同開発プロジェクト予算規模（円）':'合意した本体金額（税込・円）'}</label>
              <input id="dp-amt" type="number" min="10000" step="1000" value="${preview.base}" oninput="updateProposalCalcLive()" required class="w-full px-2.5 py-2 r-input bg-white f-mono"/>
              <div id="dp-amt-warn" class="hidden text-[11px] text-[#A63A3A] font-semibold mt-1"></div>
            </div>
          </div>

          <div class="p-3 bg-[#F6F7F5] border border-[#CFE0D8] rounded-[5px] space-y-2">
            <div class="grid grid-cols-3 gap-2 f-mono">
              <div class="p-2 bg-white border border-[#DCE2DE] rounded-[4px]"><span class="text-[10px] text-[#55626E] block">買主お支払総額</span><strong id="dp-calc-buyer" class="text-sm text-[#101D2B]">¥${preview.buyerPay.toLocaleString()}</strong></div>
              <div class="p-2 bg-white border border-[#DCE2DE] rounded-[4px]"><span class="text-[10px] text-[#55626E] block">RELAY手数料</span><strong id="dp-calc-fee" class="text-sm text-[#55626E]">¥${preview.fee.toLocaleString()}</strong></div>
              <div class="p-2 bg-[#EEF5F2] border border-[#1C8A68] rounded-[4px]"><span class="text-[10px] text-[#0E241E] font-bold block">あなたの受取予定額</span><strong id="dp-calc-seller" class="text-sm sm:text-base text-[#1C8A68]">¥${preview.sellerPayout.toLocaleString()}</strong></div>
            </div>
            <div id="dp-calc-note" class="text-[11px] text-[#33403C]">${esc(preview.formulaText)}</div>
          </div>

          <div><label class="block font-semibold mb-1">提案タイトル</label><input id="dp-title" required value="${esc(st.propForm.title)}" oninput="st.propForm.title=this.value" class="w-full px-2.5 py-2 r-input bg-white"/></div>

          <div class="p-3 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px] space-y-2">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="font-semibold text-[#101D2B]">検収期間（納品報告後の確認期間：3〜60日で自由に設定）</label>
              <div class="flex items-center gap-1.5">
                <input id="dp-insp-days" type="number" min="3" max="60" value="${Number(st.propForm.inspectionDays || 14)}" oninput="st.propForm.inspectionDays=Number(this.value)||14" required class="w-20 px-2 py-1 r-input bg-white f-mono text-center font-bold"/>
                <span class="font-semibold text-[#101D2B]">日間</span>
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5">
              ${[[7,'7日（資料・DB）'],[14,'14日（LP・標準）'],[30,'30日（SaaS・移管）'],[60,'60日（大型事業）']].map(([d,lbl]) => `<button type="button" data-insp-preset="${d}" onclick="setProposalInspectionDays(${d})" class="px-2.5 py-1 rounded-[3px] text-[11px] ${Number(st.propForm.inspectionDays||14)===d?'font-semibold bg-[#101D2B] text-white border border-[#101D2B]':'font-medium bg-[#F6F7F5] text-[#222C35] border border-[#DCE2DE] hover:border-[#101D2B]'}">${lbl}</button>`).join('')}
            </div>
            <p class="text-[11px] text-[#55626E]">※納品後に事業資産の動作確認や移管にかかる日数に合わせて当事者間で自由に決められます（長期の共同開発はフェーズごとに提案を分けるのがおすすめです）。</p>
          </div>

          <div><label class="block font-semibold mb-1">権利形態・引き継ぎ条件</label><input id="dp-license" required value="${esc(stripInspectionTag(st.propForm.license))}" oninput="st.propForm.license=this.value" placeholder="例：著作権譲渡（独占）＋Zoom引き継ぎ面談60分×1回" class="w-full px-2.5 py-2 r-input bg-white"/></div>
          <div class="space-y-1.5">
            <label class="block font-semibold">納品物の確定内容（引き渡しチェックリスト＆検収の基準になります）</label>
            <div class="flex flex-wrap gap-1">
              ${DELIVERY_CHECKLIST_PRESETS.map((txt, idx) => `<button type="button" onclick="appendDeliverablePreset(${idx})" class="px-2 py-1 bg-[#F6F7F5] hover:bg-[#EEF5F2] border border-[#DCE2DE] hover:border-[#1C8A68] rounded-[3px] text-[10px] text-[#222C35]">＋ ${esc(txt)}</button>`).join('')}
            </div>
            <textarea id="dp-deliv" rows="3" required oninput="st.propForm.deliverables=this.value" placeholder="1行に1項目ずつ入力すると、決済後に納品チェックリストとして自動表示されます" class="w-full px-2.5 py-2 r-input bg-white">${esc(st.propForm.deliverables)}</textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="st.showProposalForm=false;renderMain()" class="px-3.5 py-2 r-btn-outline">キャンセル</button>
            <button type="submit" class="px-4 py-2 r-btn-primary font-semibold">この条件で提案カードを送信 →</button>
          </div>
        </form>` : ''}

      ${list.length ? list.map(p => {
        const inspDays = getProposalInspectionDays(p);
        const cleanLicense = stripInspectionTag(p.license_terms);
        const pastDue = p.inspection_due_at && new Date() >= new Date(p.inspection_due_at);
        const remTxt = p.inspection_due_at ? formatRemainingInspection(p.inspection_due_at) : '';
        const showChecklist = ['paid','delivered','disputed'].includes(p.status);
        const chkItems = showChecklist ? getProposalChecklistItems(p) : [];
        const chkState = showChecklist ? loadChecklistState(p.id) : {};
        const chkDone = chkItems.filter((_, idx) => Boolean(chkState[String(idx)])).length;

        return `
          <div class="p-4 bg-white border border-[#101D2B] rounded-[6px] space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE2DE] pb-2">
              <div class="font-bold text-sm text-[#101D2B]">${esc(p.title)}</div>
              ${statusBadge(p.status)}
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 p-2.5 bg-[#F6F7F5] rounded-[4px] f-mono">
              <div><span class="text-[10px] text-[#55626E] block">買主お支払総額</span><strong class="text-sm text-[#101D2B]">¥${Number(p.buyer_pay_yen).toLocaleString()}</strong></div>
              <div><span class="text-[10px] text-[#55626E] block">出品者お受取額</span><strong class="text-sm text-[#1C8A68]">¥${Number(p.seller_payout_yen).toLocaleString()}</strong></div>
              ${p.inspection_due_at
                ? `<div><span class="text-[10px] text-[#55626E] block">検収期限（${inspDays}日間）</span><strong class="text-xs text-[#101D2B]">${new Date(p.inspection_due_at).toLocaleDateString('ja-JP')}</strong><span class="block text-[10px] text-[#1C8A68] font-bold">${esc(remTxt)}</span></div>`
                : `<div><span class="text-[10px] text-[#55626E] block">合意検収期間</span><strong class="text-sm text-[#101D2B]">納品後 ${inspDays}日間</strong></div>`}
            </div>

            <div class="text-[#33403C] space-y-1">
              <div><strong>権利・条件：</strong>${esc(cleanLicense)}</div>
              <div class="whitespace-pre-line"><strong>納品物：</strong>${esc(p.deliverables)}</div>
            </div>

            ${p.status === 'disputed' && p.dispute_reason ? `
              <div class="p-3 bg-[#A63A3A]/10 border border-[#A63A3A] rounded-[4px] text-[#A63A3A] space-y-1">
                <div class="font-bold">⚠ 自動送金一時停止中（異議申し立て理由）：</div>
                <div>${esc(p.dispute_reason)}</div>
              </div>` : ''}

            ${showChecklist ? `
              <div class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px] space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="font-bold text-[#101D2B]">📋 納品・引き渡しチェックリスト（双方確認用）</div>
                  <div class="flex items-center gap-2">
                    <span id="chk-prog-${p.id}" class="f-mono text-[11px] font-bold text-[#1C8A68]">${chkDone} / ${chkItems.length} 確認済</span>
                    <button type="button" onclick="shareChecklistToChat('${p.id}','${active.id}')" class="px-2.5 py-1 r-btn-outline text-[11px]">確認状況をチャット共有</button>
                  </div>
                </div>
                <div class="space-y-1.5">
                  ${chkItems.map((item, idx) => `
                    <label class="flex items-start gap-2 p-2 bg-white border border-[#DCE2DE] rounded-[4px] cursor-pointer hover:border-[#1C8A68] transition-colors">
                      <input type="checkbox" data-chk-prop="${p.id}" ${chkState[String(idx)] ? 'checked' : ''} onchange="toggleDeliveryCheck('${p.id}', ${idx}, this.checked)" class="mt-0.5"/>
                      <span class="text-[#222C35] leading-snug">${esc(item)}</span>
                    </label>`).join('')}
                </div>
              </div>` : ''}

            <div class="flex flex-wrap gap-2 pt-1">
              ${p.status === 'proposed' && (isBuyer || isAdmin()) ? `<button type="button" onclick="payDealProposal('${p.id}')" class="px-4 py-2.5 r-btn-primary font-semibold">合意してStripe決済へ進む（カード／銀行振込） →</button>` : ''}
              ${p.status === 'proposed' && (isSeller || isAdmin()) ? `<button type="button" onclick="cancelProposal('${p.id}','${active.id}')" class="px-3 py-2 r-btn-outline text-[#A63A3A]">提案を取り下げる</button>` : ''}
              ${p.status === 'paid' && (isSeller || isAdmin()) ? `<button type="button" onclick="markProposalDelivered('${p.id}','${active.id}')" class="px-4 py-2.5 r-btn-navy font-semibold">正式な納品を報告する（${inspDays}日間検収スタート） →</button>` : ''}
              ${(p.status === 'delivered' || p.status === 'paid') && (isBuyer || isAdmin()) ? `<button type="button" onclick="releaseProposalPayout('${p.id}','${active.id}')" class="px-4 py-2.5 r-btn-primary font-semibold">✓ 検収OK（取引完了・出品者へ自動送金）</button>` : ''}
              ${p.status === 'delivered' && isBuyer ? `<button type="button" onclick="disputeProposal('${p.id}','${active.id}')" class="px-3 py-2 border border-[#A63A3A] text-[#A63A3A] bg-white hover:bg-[#A63A3A]/5 rounded-[4px] font-semibold">⚠ 重大欠陥を申告（送金一時停止）</button>` : ''}
              ${p.status === 'delivered' && pastDue && isSeller ? `<button type="button" onclick="releaseProposalPayout('${p.id}','${active.id}')" class="px-4 py-2.5 r-btn-primary font-semibold">検収期限（${inspDays}日）経過・完了して売上を受け取る →</button>` : ''}
              ${p.status === 'disputed' && isAdmin() ? `<button type="button" onclick="releaseProposalPayout('${p.id}','${active.id}')" class="px-3 py-2 r-btn-primary">【運営】問題解決済として送金実行</button>` : ''}
              ${['paid','delivered','disputed'].includes(p.status) ? `<button type="button" onclick="contactAdminSupportForDeal('${p.id}','${active.id}')" class="px-3 py-2 r-btn-outline text-[#55626E] hover:text-[#101D2B]">🛡 運営サポートへ緊急相談</button>` : ''}
            </div>
          </div>`;
      }).join('') : `<p class="text-[#55626E]">チャットで条件が固まったら、出品者から「取引条件・お見積り提案カード」を送信して自動決済へ進めます。</p>`}
    </div>`;
}

// relay-views.js の renderMain() 末尾から呼び出されるクリーンなマウント関数
function mountConnectSlots() {
  if (st.sec === 'seller' && st.user) {
    const slot = document.getElementById('seller-connect-slot');
    if (slot) slot.innerHTML = `<div id="connect-seller-kyc">${renderConnectKycCard('seller')}</div>`;
  }
  if (st.sec === 'deals' && st.user) {
    const active = st.offers.find(o => o.id === st.activeDealId) || st.offers[0];
    const slot = document.getElementById('deal-connect-slot');
    if (active && slot) {
      if (!st.proposalsByOffer[active.id]) {
        st.proposalsByOffer[active.id] = [];
        loadProposalsForActiveDeal().then(() => renderMain());
      }
      slot.innerHTML = renderProposalWorkspace(active);
    }
  }
}

// アプリ起動
renderAll();
initApp();
