// =========================================================================
// RELAY MODULE 2: relay-views.js
// Navigation & Action Badges, How-To Trade Guide & FAQ, Shared UI Blocks,
// All 15 Page Renderers (Home ~ Admin), Detail Drawer, NDA & Legal Modals
// =========================================================================

// =========================================================================
// 8. NAVIGATION & CHROME (WITH ACTION-REQUIRED NOTIFICATION BADGES)
// =========================================================================
async function go(sec, opts = {}) {
  st.sec = sec;
  st.rId = opts.rId || null;
  if (opts.mCat) st.mCat = opts.mCat;
  if (opts.iFilter) st.iFilter = opts.iFilter;
  if (opts.submitType) st.submitType = opts.submitType;
  if (opts.adminTab) st.adminTab = opts.adminTab;
  if (opts.dealId) { st.activeDealId = opts.dealId; st.mobileDealView = 'chat'; }
  if (opts.authMode) st.authMode = opts.authMode;
  if (opts.authRole) st.authRole = opts.authRole;
  if (!opts.keepSearch) { st.searchQ = ''; st.sortBy = 'new'; }

  if (sec === 'news') markAllNewsRead();

  const newHash = sec === 'reports' && st.rId
    ? `#reports/${st.rId}`
    : (sec === 'deals' && st.activeDealId
        ? `#deals/${st.activeDealId}`
        : (sec === 'submit' && st.submitType
            ? `#submit/${st.submitType}`
            : `#${sec}`));
  if (location.hash !== newHash) history.pushState(null, '', newHash);
  document.title = PAGE_TITLES[sec] || PAGE_TITLES.home;

  if (sec === 'reports' && st.rId) {
    const repObj = st.reports.find(x => String(x.id) === String(st.rId));
    await Promise.all([loadQuestions('report', st.rId), trackViewCount('reports', repObj)]);
  }
  if (sec === 'deals' && st.activeDealId) {
    await Promise.all([
      loadDealMsgs(st.activeDealId),
      typeof loadProposalsForActiveDeal === 'function' ? loadProposalsForActiveDeal() : Promise.resolve()
    ]);
  }
  if (sec === 'admin' && isAdmin()) await loadAdminData();

  toggleMobDrawer(false);
  renderAll();
  if (sec === 'deals') scrollDealChatToBottom();
  else window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAll() {
  document.title = PAGE_TITLES[st.sec] || PAGE_TITLES.home;

  const fpBanner = document.getElementById('free-period-banner');
  if (fpBanner) {
    if (isSystemFreePeriod() && !st.freeBannerDismissed) {
      document.getElementById('free-period-banner-text').textContent =
        `${st.siteSettings.free_until_date}まで月額・年会費無料（成約時の取引手数料・個別支援費は通常適用）。詳細は料金ページへ。`;
      fpBanner.classList.remove('hidden');
    } else {
      fpBanner.classList.add('hidden');
    }
  }

  const sbEl = document.getElementById('site-banner');
  if (sbEl) {
    if (st.siteSettings.banner_enabled && st.siteSettings.banner_text) {
      document.getElementById('site-banner-text').textContent = st.siteSettings.banner_text;
      sbEl.classList.remove('hidden');
    } else sbEl.classList.add('hidden');
  }
  document.getElementById('maint-banner')?.classList.toggle('hidden', !st.siteSettings.maintenance_mode);

  const unreadNews = unreadNewsCount();
  const actionInfo = getActionBadgeCounts();

  // 要アクション上部バー（取引ルーム以外の画面で、未承認提案・納品待ち・検収待ちがある場合に表示）
  const alertBar = document.getElementById('action-alert-bar');
  const alertText = document.getElementById('action-alert-text');
  if (alertBar && alertText) {
    if (st.user && actionInfo.dealActions > 0 && st.sec !== 'deals') {
      alertText.textContent = `${actionInfo.reasons.slice(0, 2).join(' ／ ')} が ${actionInfo.dealActions}件 あります。`;
      alertBar.classList.remove('hidden');
    } else {
      alertBar.classList.add('hidden');
    }
  }

  const navItems = [
    { id: 'market', label: '事業資産' },
    { id: 'reports', label: '検死録' },
    { id: 'ideas', label: 'アイデア' },
    { id: 'howto', label: '取引方法' },
    { id: 'pricing', label: '料金' },
    { id: 'deals', label: '取引ルーム', cnt: st.offers.length, alertCnt: actionInfo.dealActions },
    { id: 'news', label: 'お知らせ', cnt: unreadNews }
  ];
  document.getElementById('top-nav').innerHTML = navItems.map(n => `
    <button onclick="go('${n.id}')" class="px-2 py-1.5 rounded-[4px] transition-colors flex items-center gap-1 whitespace-nowrap text-xs ${st.sec === n.id ? 'bg-[#E5EAE7] text-[#101D2B] font-semibold' : 'text-[#55626E] hover:text-[#101D2B]'}">
      <span>${n.label}</span>
      ${n.alertCnt ? `<span class="px-1.5 py-0.5 r-badge-alert f-mono text-[9px] leading-none" title="要アクション">${n.alertCnt}</span>` : (n.cnt ? `<span class="px-1 bg-[#1C8A68] text-white f-mono text-[9px] rounded-[2px]">${n.cnt}</span>` : '')}
    </button>`).join('');

  document.getElementById('mob-drawer-links').innerHTML = [
    { id: 'home', label: 'トップ（提供価値・運営体制・創業の思い）' },
    { id: 'market', label: '解体パーツ（再利用できる事業資産）', hi: true },
    { id: 'reports', label: '検死レポート（事業撤退・検証録）' },
    { id: 'ideas', label: '次世代アイデア（学生・個人×企業共創）' },
    { id: 'corporate', label: '企業の皆様へ（資産探索・課題テーマ公募）', hi: true },
    { id: 'submit', label: '＋ 無料で出品する（AI作成支援つき）', hi: true },
    { id: 'overview', label: 'サービス概要・新着一覧' },
    { id: 'pricing', label: '料金プラン・手数料シミュレーター' },
    { id: 'partner', label: `創設パートナー募集（先着100社・残${st.siteSettings.pro_remaining_slots}）` },
    { id: 'deals', label: `取引専用ルーム (${st.offers.length})${actionInfo.dealActions ? ` ★要対応${actionInfo.dealActions}` : ''}` },
    { id: 'seller', label: `出品者ダッシュボード${actionInfo.sellerKycNeeded ? '（口座未設定）' : ''}` },
    { id: 'news', label: `お知らせ・運営方針${unreadNews ? ` (未読${unreadNews})` : ''}` },
    { id: 'mypage', label: 'マイページ・会員登録' },
    ...(isAdmin() ? [{ id: 'admin', label: '運営管理センター（ADMIN）', hi: true }] : [])
  ].map(n => `<button onclick="go('${n.id}')" class="w-full text-left px-3 py-2.5 rounded-[4px] ${st.sec===n.id?'bg-[#101D2B] text-white font-semibold':(n.hi?'bg-[#F2F4F2] text-[#1C8A68] font-semibold':'hover:bg-[#F6F7F5]')}">${n.label}</button>`).join('');

  const admBtn = document.getElementById('hdr-admin-btn');
  if (admBtn) {
    admBtn.classList.toggle('hidden', !isAdmin());
    admBtn.classList.toggle('inline-flex', isAdmin());
  }
  document.getElementById('hdr-auth-label').textContent = st.user ? (st.profile?.display_name || 'マイページ') : 'ログイン';
  const bd = document.getElementById('hdr-badge');
  if (bd) {
    if (st.user && st.offers.length) { bd.textContent = st.offers.length; bd.classList.remove('hidden'); } else bd.classList.add('hidden');
  }
  const dot = document.getElementById('hdr-action-dot');
  if (dot) {
    const badgeNum = actionInfo.dealActions + (actionInfo.sellerKycNeeded ? 1 : 0);
    if (st.user && badgeNum > 0) {
      dot.textContent = badgeNum;
      dot.classList.remove('hidden');
      dot.classList.add('inline-flex');
    } else {
      dot.classList.add('hidden');
      dot.classList.remove('inline-flex');
    }
  }

  const mTabs = [
    { id: 'home', label: 'トップ', d: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z' },
    { id: 'market', label: '探す', d: 'M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z' },
    { id: 'submit', label: '無料出品', d: 'M12 5v14M5 12h14' },
    { id: 'deals', label: '取引', d: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z', cnt: st.offers.length, alertCnt: actionInfo.dealActions },
    { id: 'mypage', label: 'マイページ', d: 'M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 7a4 4 0 100-8 4 4 0 000 8', alertCnt: actionInfo.sellerKycNeeded ? 1 : 0 }
  ];
  document.getElementById('mob-nav').innerHTML = mTabs.map(t => `
    <button onclick="go('${t.id}')" class="relative flex flex-col items-center justify-center gap-0.5 ${st.sec === t.id ? 'text-[#1C8A68] border-t-2 border-[#1C8A68] font-semibold' : 'text-[#55626E]'}">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="${t.d}"/></svg>
      <span>${t.label}</span>
      ${t.alertCnt ? `<span class="absolute top-1 right-2.5 px-1.5 py-0.5 r-badge-alert f-mono text-[9px] leading-none">${t.alertCnt}</span>` : (t.cnt ? `<span class="absolute top-1 right-2.5 px-1 bg-[#1C8A68] text-white f-mono text-[9px] rounded-[2px]">${t.cnt}</span>` : '')}
    </button>`).join('');

  renderMain();
}

// =========================================================================
// 9. SHARED UI BLOCKS (INCLUDING NEW HOW-TO-TRADE GUIDE, FAQ & STATUS BAR)
// =========================================================================
function renderHowToGuideContent(isModal = false) {
  const steps = [
    { num: '01', tag: 'NDA・相談', title: '電磁的NDA同意 ＆ 条件相談', body: '気になる事業資産やアイデアに公開質問やオファーを送信。アイデアの核心設計は、法人実名審査を通過した企業のみ電磁的NDA（3年有効・足跡記録）へ同意後に閲覧できます。' },
    { num: '02', tag: '提案カード', title: '条件提案カードで合意を確定', body: 'チャットで引き渡し内容・権利形態・金額・検収期間（3〜60日で自由設定）が固まったら、出品者が「提案カード」を送信。手数料と受取予定額も自動計算されます。' },
    { num: '03', tag: 'エスクロー決済', title: 'Stripe決済（代金を一時預かり）', body: '買主がクレジットカードまたは専用口座への銀行振込で決済。この時点では代金はStripe上のプラットフォーム口座で保護され、出品者へはまだ送金されません。' },
    { num: '04', tag: '引き渡し・検収', title: '納品チェック ＆ 合意した検収期間', body: '入金確認後、出品者がチェックリストに沿って引き渡し「納品報告」を実施。提案時に決めた検収期間（3〜60日）内で、買主が動作確認やアカウント移管を点検します。' },
    { num: '05', tag: '自動送金・評価', title: '検収OK → Stripe Connect自動送金', body: '買主が「検収OK」を押す（または異議なく検収期限を経過）と、Stripe Connect経由で出品者口座へ自動振込を実行。最後に双方で評価（★1〜5）を記録して完了です。' }
  ];

  return `
    <div class="space-y-7">
      <!-- 1. 5ステップ図解 -->
      <section class="space-y-3">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span class="f-mono text-[11px] text-[#1C8A68] font-bold">5-STEP ESCROW FLOW</span>
            <h3 class="f-serif text-lg sm:text-xl font-bold text-[#101D2B]">RELAYの安全な取引フロー（5ステップ）</h3>
          </div>
          <span class="text-xs text-[#55626E]">提案カード（検収期間3〜60日自由設定） × Stripe Connect自動送金</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-5 gap-3">
          ${steps.map((s, idx) => `
            <div class="r-card p-4 flex flex-col justify-between gap-2 relative border-t-4 ${idx === 4 ? 'border-t-[#1C8A68] bg-[#EEF5F2]/50' : idx === 2 ? 'border-t-[#101D2B]' : 'border-t-[#CFE0D8]'}">
              <div class="space-y-1.5">
                <div class="flex items-center justify-between gap-1">
                  <span class="f-mono text-xs font-bold ${idx===4?'text-[#1C8A68]':'text-[#101D2B]'}">STEP ${s.num}</span>
                  <span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px] text-[10px] font-semibold text-[#55626E]">${s.tag}</span>
                </div>
                <div class="font-bold text-xs sm:text-sm text-[#101D2B] leading-snug">${s.title}</div>
                <p class="text-[11px] sm:text-xs text-[#33403C] leading-relaxed">${s.body}</p>
              </div>
            </div>`).join('')}
        </div>
      </section>

      <!-- 2. 安心・安全の3大ポイント -->
      <section class="rounded-[8px] bg-[#EEF5F2] border border-[#CFE0D8] p-4 sm:p-6 space-y-3">
        <div class="f-mono text-[11px] text-[#1C8A68] font-bold">SAFETY &amp; PROTECTION</div>
        <h3 class="f-serif text-base sm:text-lg font-bold text-[#0E241E]">買い手も売り手も（18歳未満も）安心して取引できる3つの仕組み</h3>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div class="bg-white border border-[#CFE0D8] rounded-[5px] p-4 space-y-1.5">
            <div class="font-bold text-sm text-[#101D2B]">1. Stripe社による安全な決済処理</div>
            <p class="text-[#33403C] leading-relaxed">クレジットカード決済・銀行振込・本人確認（KYC）は世界標準の決済基盤<strong>Stripe社</strong>が直接処理。RELAYサーバーにカード番号や身分証原本が保存されることはありません。</p>
          </div>
          <div class="bg-white border border-[#CFE0D8] rounded-[5px] p-4 space-y-1.5">
            <div class="font-bold text-sm text-[#101D2B]">2. 検収完了まで代金を保護（異議申立対応）</div>
            <p class="text-[#33403C] leading-relaxed">納品後、合意した検収期間（3〜60日）が終わるまで代金は保護されます。万一「説明と著しく違う・ファイル欠損」があれば、ワンクリックで自動送金を一時停止し事務局が介入します。</p>
          </div>
          <div class="bg-white border border-[#CFE0D8] rounded-[5px] p-4 space-y-1.5">
            <div class="font-bold text-sm text-[#101D2B]">3. 18歳未満は保護者名義KYC・口座で受取</div>
            <p class="text-[#33403C] leading-relaxed">未成年出品は実名・学校名非公開＆親権者同意2段階ゲートを必須化。売上受取も<strong>保護者ご本人の身分証・口座</strong>をStripe Connectへ登録する公式運用で安全に受け取れます。</p>
          </div>
        </div>
      </section>

      <!-- 3. 手数料・スケジュール表 -->
      <section class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="f-serif text-base sm:text-lg font-bold text-[#101D2B]">手数料・決済＆送金スケジュール一覧</h3>
          <button type="button" onclick="${isModal ? 'closeHowToModal();' : ''}go('pricing')" class="text-xs font-semibold text-[#1C8A68] hover:underline">手取りシミュレーターを試す →</button>
        </div>
        <div class="tbl-wrap border border-[#DCE2DE] rounded-[6px] bg-white">
          <table class="w-full min-w-[560px] text-xs text-left">
            <thead class="bg-[#F2F4F2] border-b border-[#DCE2DE] text-[#101D2B]">
              <tr>
                <th class="p-3">取引区分 / 項目</th>
                <th class="p-3">手数料（税込）</th>
                <th class="p-3">負担者・精算方式</th>
                <th class="p-3">反映・送金タイミング</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#DCE2DE] text-[#222C35]">
              <tr>
                <th class="p-3 bg-[#F6F7F5] font-semibold">解体パーツ売買<span class="block text-[10px] font-normal text-[#55626E]">最低価格 ¥30,000〜</span></th>
                <td class="p-3 f-mono font-bold">成約額の 15%<span class="block text-[10px] font-normal text-[#55626E]">（最低 ¥5,000）</span></td>
                <td class="p-3">出品者受取額から自動控除<br><span class="text-[#55626E]">（買主支払額＝提示価格どおり）</span></td>
                <td class="p-3">検収OK（または合意した検収期限の経過）後、Stripe Connectから自動送金手続き</td>
              </tr>
              <tr>
                <th class="p-3 bg-[#F6F7F5] font-semibold">アイデア企画買取</th>
                <td class="p-3 f-mono font-bold">買取額の 15%<span class="block text-[10px] font-normal text-[#55626E]">（最低 ¥15,000）</span></td>
                <td class="p-3">買主企業が上乗せ負担<br><span class="text-[#1C8A68] font-semibold">（出品者は買取額を全額受取）</span></td>
                <td class="p-3">検収完了後、Stripe Connect経由で出品者（18歳未満は保護者）口座へ送金</td>
              </tr>
              <tr>
                <th class="p-3 bg-[#F6F7F5] font-semibold">共同開発契約</th>
                <td class="p-3 f-mono font-bold">¥55,000<span class="block text-[10px] font-normal text-[#55626E]">（予算100万円〜は¥110,000）</span></td>
                <td class="p-3">買主企業が負担<br><span class="text-[#55626E]">（支援金同時決済にも対応）</span></td>
                <td class="p-3">合意条件に基づきStripe決済・検収完了後に精算</td>
              </tr>
              <tr>
                <th class="p-3 bg-[#F6F7F5] font-semibold">決済反映の目安</th>
                <td class="p-3" colspan="2">クレジットカード：<strong>即時反映</strong> ／ 銀行振込（専用口座）：<strong>営業時間内は数分〜数時間（夜間・休日は翌営業日）</strong></td>
                <td class="p-3">着金検知後、取引ルームが自動で「納品待ち」へ移行</td>
              </tr>
              <tr>
                <th class="p-3 bg-[#F6F7F5] font-semibold">銀行口座への着金</th>
                <td class="p-3" colspan="3">検収完了によりStripe Connectへ送金（Transfer）された売上は、Stripeの入金スケジュールに従い通常<strong>約4営業日前後</strong>で登録済みの日本国内銀行口座へ自動振込されます。</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 4. よくある質問（FAQアコーディオン） -->
      <section class="space-y-3">
        <div>
          <span class="f-mono text-[11px] text-[#55626E] font-bold">FAQ</span>
          <h3 class="f-serif text-base sm:text-lg font-bold text-[#101D2B]">よくある質問（決済・検収・未成年・NDA・返金）</h3>
        </div>
        <div class="space-y-2">
          ${RELAY_FAQS.map((item, idx) => `
            <details class="r-faq r-card overflow-hidden" ${idx === 0 ? 'open' : ''}>
              <summary class="px-4 py-3.5 flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-[#101D2B] hover:bg-[#F6F7F5] transition-colors">
                <span class="flex items-start gap-2"><span class="f-mono text-[#1C8A68] shrink-0">Q${idx+1}.</span><span>${esc(item.q)}</span></span>
                <span class="r-faq-arrow f-mono text-xs text-[#55626E] shrink-0">▼</span>
              </summary>
              <div class="px-4 pb-4 pt-1 text-xs sm:text-sm text-[#33403C] leading-relaxed border-t border-[#E5EAE7] bg-[#F6F7F5]/60">
                ${esc(item.a)}
              </div>
            </details>`).join('')}
        </div>
      </section>

      <!-- CTA -->
      <div class="p-4 bg-[#0E241E] text-white rounded-[6px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <div class="font-bold text-sm">取引や口座登録で迷ったら、いつでも事務局へご相談ください</div>
          <div class="text-[#9ADBC4] mt-0.5">運営：マイスト株式会社 RELAY運営事務局（${SUPPORT_EMAIL}）</div>
        </div>
        <div class="flex flex-wrap gap-2 shrink-0">
          <button type="button" onclick="${isModal ? 'closeHowToModal();' : ''}go('seller')" class="px-3.5 py-2 bg-white text-[#0E241E] font-semibold rounded-[4px]">受取口座を設定する →</button>
          <button type="button" onclick="${isModal ? 'closeHowToModal();' : ''}go('submit')" class="px-3.5 py-2 bg-[#1C8A68] text-white font-semibold rounded-[4px]">＋ 無料で出品する</button>
        </div>
      </div>
    </div>`;
}

function openHowToModal() {
  const body = document.getElementById('howto-modal-body');
  if (body) body.innerHTML = renderHowToGuideContent(true);
  document.getElementById('howto-modal')?.classList.replace('hidden', 'flex');
}

function closeHowToModal() {
  document.getElementById('howto-modal')?.classList.replace('flex', 'hidden');
}

function renderHomeHowToDigest() {
  const steps = [
    ['01', 'NDA同意＆相談', '法人審査済企業と安全に条件確認'],
    ['02', '提案カード送信', '金額・納品物・手取り額を明確化'],
    ['03', 'エスクロー決済', 'カード／銀行振込をStripeで保護'],
    ['04', '引き渡し＆自由検収', '3〜60日で設定・チェック＆異議停止可'],
    ['05', '検収OK→自動送金', 'Stripe Connectで口座へ自動振込']
  ];
  return `
    <section class="r-card p-5 sm:p-8 space-y-5">
      <div class="flex flex-wrap items-end justify-between gap-3 border-b border-[#DCE2DE] pb-4">
        <div>
          <span class="f-mono text-xs text-[#1C8A68] font-bold tracking-widest">HOW IT WORKS · SAFE ESCROW</span>
          <h2 class="f-serif text-xl sm:text-2xl font-bold text-[#111D1A] mt-1">取引の進め方（提案 → 決済預かり → 検収（3〜60日自由設定） → 自動送金）</h2>
        </div>
        <div class="flex flex-wrap gap-2 text-xs">
          <button type="button" onclick="openHowToModal()" class="px-3.5 py-2 r-btn-outline text-[#1C8A68] border-[#1C8A68] font-semibold">FAQ・手数料表をすぐ見る</button>
          <button type="button" onclick="go('howto')" class="px-3.5 py-2 r-btn-navy font-semibold">詳しい取引ガイドページへ →</button>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
        ${steps.map(([num, title, desc], i) => `
          <div class="p-3.5 rounded-[5px] border ${i===4?'bg-[#EEF5F2] border-[#1C8A68]':'bg-[#F6F7F5] border-[#DCE2DE]'} space-y-1">
            <span class="f-mono text-[11px] font-bold ${i===4?'text-[#1C8A68]':'text-[#101D2B]'}">STEP ${num}</span>
            <div class="font-bold text-sm text-[#101D2B]">${title}</div>
            <p class="text-[#55626E] leading-relaxed">${desc}</p>
          </div>`).join('')}
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-1">
        <div class="p-3 bg-white border border-[#DCE2DE] rounded-[4px] flex items-start gap-2.5">
          <span class="px-1.5 py-0.5 bg-[#101D2B] text-white f-mono text-[10px] rounded-[2px] shrink-0">STRIPE</span>
          <span class="text-[#33403C]">カード情報・口座情報はStripe社が直接処理。RELAY側でカード情報を保持しません。</span>
        </div>
        <div class="p-3 bg-white border border-[#DCE2DE] rounded-[4px] flex items-start gap-2.5">
          <span class="px-1.5 py-0.5 bg-[#1C8A68] text-white f-mono text-[10px] rounded-[2px] shrink-0">自由検収</span>
          <span class="text-[#33403C]">納品確認が終わるまで送金を保護。問題時はボタン1つで自動送金を一時停止できます。</span>
        </div>
        <div class="p-3 bg-white border border-[#DCE2DE] rounded-[4px] flex items-start gap-2.5">
          <span class="px-1.5 py-0.5 r-badge-gold f-mono text-[10px] font-bold shrink-0">未成年保護</span>
          <span class="text-[#33403C]">18歳未満は親権者同意2段階ゲート＋保護者名義の本人確認・口座で安全に受取可能です。</span>
        </div>
      </div>
    </section>`;
}

function renderDealStatusBar(active) {
  if (!active) return '';
  const props = st.proposalsByOffer[active.id] || [];
  const prog = getDealProgressInfo(active, props);
  const steps = [
    { idx: 1, label: '交渉中' },
    { idx: 2, label: '提案中' },
    { idx: 3, label: '決済済・納品待ち' },
    { idx: 4, label: prog.remainingText ? `検収中(${prog.remainingText})` : '検収中' },
    { idx: 5, label: '完了・自動送金' }
  ];
  return `
    <div class="p-3.5 sm:p-4 bg-[#F6F7F5] border-b border-[#DCE2DE] space-y-2.5">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2">
          <span class="f-mono text-[10px] text-[#55626E] font-bold">DEAL STATUS</span>
          <span class="px-2 py-0.5 rounded-[3px] font-bold text-[11px] ${prog.badgeClass}">${esc(prog.label)}</span>
        </div>
        <button type="button" onclick="openHowToModal()" class="text-[11px] text-[#1C8A68] font-semibold hover:underline">取引の流れ・検収ルールを確認 ↗</button>
      </div>

      <div class="grid grid-cols-5 gap-1 sm:gap-2">
        ${steps.map(s => {
          const done = prog.step > s.idx;
          const cur = prog.step === s.idx;
          const disputed = cur && prog.label.includes('異議');
          return `
            <div class="flex flex-col items-center text-center gap-1 p-1.5 sm:p-2 rounded-[4px] border ${disputed ? 'border-[#A63A3A] bg-[#A63A3A]/10' : cur ? 'border-[#1C8A68] bg-[#EEF5F2]' : done ? 'border-[#CFE0D8] bg-white' : 'border-[#DCE2DE] bg-white/50 opacity-70'}">
              <span class="r-step-dot f-mono ${disputed ? 'bg-[#A63A3A] text-white' : cur ? 'bg-[#1C8A68] text-white' : done ? 'bg-[#101D2B] text-white' : 'bg-[#DCE2DE] text-[#55626E]'}">${done ? '✓' : s.idx}</span>
              <span class="text-[10px] sm:text-[11px] leading-tight font-semibold ${disputed ? 'text-[#A63A3A]' : cur ? 'text-[#0E241E]' : 'text-[#55626E]'}">${esc(s.label)}</span>
            </div>`;
        }).join('')}
      </div>

      ${prog.nextAction ? `
        <div class="px-3 py-2 bg-white border border-[#DCE2DE] rounded-[4px] text-[11px] sm:text-xs text-[#222C35] flex items-start gap-2">
          <span class="font-bold text-[#1C8A68] shrink-0">次のアクション：</span>
          <span>${esc(prog.nextAction)}</span>
        </div>` : ''}
    </div>`;
}

function renderAnnouncementsCompact(maxCount = 3) {
  const list = st.announcements.slice(0, maxCount);
  return `
    <section class="r-card px-4 py-3.5 sm:px-6 sm:py-4">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#DCE2DE]">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 bg-[#0E241E] text-white f-mono text-[10px] font-semibold rounded-[2px]">NEWS</span>
          <h2 class="f-serif text-sm sm:text-base font-bold text-[#101D2B]">お知らせ・運営方針</h2>
        </div>
        <div class="flex items-center gap-2.5 text-xs">
          ${isAdmin() ? `<button type="button" onclick="go('admin',{adminTab:'news'})" class="px-2 py-0.5 border border-[#1C8A68] text-[#1C8A68] rounded-[4px] font-semibold">＋ 配信管理</button>` : ''}
          <button type="button" onclick="go('news')" class="text-[#1C8A68] font-medium hover:underline">すべて見る →</button>
        </div>
      </div>

      ${list.length ? `
        <div class="divide-y divide-[#E5EAE7]">
          ${list.map(a => {
            const unread = !isAnnRead(a.id);
            const oneLineBody = String(a.body || '').replace(/\s+/g, ' ').trim();
            return `
              <article onclick="go('news')" class="py-2.5 first:pt-2.5 last:pb-0.5 cursor-pointer group flex items-center gap-2 sm:gap-3 min-w-0">
                ${unread ? `<span class="w-2 h-2 rounded-full bg-[#1C8A68] shrink-0" title="未読"></span>` : `<span class="w-2 h-2 rounded-full bg-transparent shrink-0"></span>`}
                <span class="f-mono text-[11px] text-[#55626E] shrink-0">${esc(a.published_date)}</span>
                <span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] text-[#101D2B] text-[10px] font-medium rounded-[2px] shrink-0">${esc(a.category)}</span>
                ${a.is_pinned ? `<span class="hidden sm:inline-block px-1.5 py-0.5 r-badge-gold f-mono text-[10px] font-semibold shrink-0">固定</span>` : ''}
                <div class="min-w-0 flex-1 truncate text-xs sm:text-sm">
                  <span class="font-bold text-[#101D2B] group-hover:text-[#1C8A68] transition-colors">${esc(a.title)}</span>
                  ${oneLineBody ? `<span class="text-[#55626E] ml-1.5">— ${esc(oneLineBody)}</span>` : ''}
                </div>
                <span class="text-xs text-[#1C8A68] shrink-0 opacity-75 group-hover:opacity-100">→</span>
              </article>`;
          }).join('')}
        </div>
      ` : `<p class="text-xs text-[#55626E] pt-2.5">現在公開中のお知らせはありません。</p>`}
    </section>`;
}

function renderQABlock(t, id, sellerId, isSampleItem = false) {
  if (isSampleItem) {
    return `
      <div class="mt-6 pt-5 border-t border-[#DCE2DE] space-y-2">
        <div class="flex items-center justify-between"><h3 class="text-sm font-bold text-[#101D2B]">公開質問コメント</h3><span class="f-mono text-[10px] text-[#55626E]">SAMPLE（架空の記入例）</span></div>
        <p class="text-xs text-[#55626E] bg-[#F2F4F2] border border-[#DCE2DE] p-3 rounded-[4px]">こちらは掲載形式を示す架空の記入例（サンプル）のため、公開質問の投稿はできません。実案件にのみ質問できます。</p>
      </div>`;
  }
  const list = st.questionsMap[lkKey(t, id)] || [];
  return `
    <div class="mt-6 pt-5 border-t border-[#DCE2DE] space-y-3">
      <div class="flex items-center justify-between"><h3 class="text-sm font-bold text-[#101D2B]">公開質問コメント（${list.length}件）</h3><span class="f-mono text-[10px] text-[#55626E]">外部連絡先の記載禁止</span></div>
      ${list.length ? `<div class="space-y-2.5">${list.map(q => `
        <div class="p-3.5 border border-[#DCE2DE] rounded-[4px] text-xs sm:text-sm ${q.is_seller_reply ? 'bg-[#F2F4F2] border-l-2 border-l-[#1C8A68]' : 'bg-[#F6F7F5]'}">
          <div class="flex justify-between gap-2 mb-1 text-xs"><span class="font-semibold text-[#101D2B]">${esc(q.author_name)} ${q.is_seller_reply ? '<span class="ml-1 px-1.5 py-0.5 bg-[#1C8A68] text-white text-[10px] rounded-[2px]">出品者回答</span>' : ''}</span><span class="f-mono text-[10px] text-[#55626E]">${new Date(q.created_at).toLocaleString('ja-JP')}</span></div>
          <p class="whitespace-pre-line leading-relaxed break-words">${esc(q.body)}</p>
        </div>`).join('')}</div>` : `<p class="text-xs text-[#55626E]">まだ質問はありません。</p>`}
      ${st.user ? `
        <form onsubmit="postQuestion(event,'${t}','${id}','${sellerId||''}')" class="flex flex-col sm:flex-row gap-2">
          <input id="q-in-${t}-${id}" required maxlength="500" placeholder="権利範囲・動作環境・引き継ぎ条件について質問する..." class="flex-1 px-3 py-2.5 r-input"/>
          <button type="submit" class="px-4 py-2.5 r-btn-navy text-xs shrink-0">質問を投稿</button>
        </form>` : `<p class="text-xs text-[#55626E]"><button onclick="closeDrawer();go('mypage')" class="underline text-[#1C8A68] font-medium">ログイン</button>すると質問を投稿できます。</p>`}
    </div>`;
}

function renderCorporateForm(type, btnLabel) {
  const p = st.corpPresetInterest || '';
  const opts = [
    '【買い手リクエスト】欲しい事業資産（コード・レシピ・検証資料）の探索・紹介相談',
    '【共創スポンサー】自社課題テーマでの企画・アイデア公募（スポット公募相談）',
    '【売り手企業】休止・撤退事業の資産整理・切り出し出品のご相談',
    'Pro創設パートナー先行登録（先着100社・半年会費¥0・以降月額¥9,800）',
    '法人向けオンライン説明会・資料請求',
    'Enterpriseプラン（月額¥49,800〜・継続公募＆複数担当者枠）'
  ];
  return `
    <form onsubmit="submitCorporateInquiry(event,'${type}')" class="space-y-3.5 text-sm">
      <div style="position:absolute;left:-9999px;opacity:0;pointer-events:none;" aria-hidden="true"><input name="website_hp" tabindex="-1" autocomplete="off"/></div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">会社名・団体名 <span class="text-[#A63A3A]">*</span></label><input name="company_name" required placeholder="例：株式会社〇〇" class="w-full px-3 py-2.5 r-input"/></div>
        <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">法人番号（任意）</label><input name="corporate_number" placeholder="13桁の法人番号" class="w-full px-3 py-2.5 r-input f-mono"/></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">ご担当者名 <span class="text-[#A63A3A]">*</span></label><input name="contact_name" required placeholder="例：山田 太郎" class="w-full px-3 py-2.5 r-input"/></div>
        <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">部署・役職</label><input name="department" placeholder="例：新規事業開発部" class="w-full px-3 py-2.5 r-input"/></div>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">法人メールアドレス <span class="text-[#A63A3A]">*</span></label><input name="email" type="email" required placeholder="name@company.co.jp" class="w-full px-3 py-2.5 r-input"/></div>
        <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">電話番号（任意）</label><input name="phone" type="tel" placeholder="03-XXXX-XXXX" class="w-full px-3 py-2.5 r-input"/></div>
      </div>
      <div>
        <label class="block text-xs font-semibold text-[#101D2B] mb-1">ご相談・リクエスト種別</label>
        <select id="corp-interest-select" name="interest" class="w-full px-3 py-2.5 r-input">
          ${(type === 'founding_partner' ? [opts[3], ...opts.filter((_,i)=>i!==3)] : opts).map(o => `<option value="${esc(o)}" ${p===o?'selected':''}>${esc(o)}</option>`).join('')}
        </select>
      </div>
      <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">探している資産の条件・公募したい課題テーマ・予算感など</label><textarea name="message" rows="3" placeholder="例：予約・顧客管理系のReact/Supabase基盤を予算30〜50万円で探している／食・農業分野の新規事業テーマで学生企画を公募したい 等" class="w-full px-3 py-2.5 r-input"></textarea></div>
      <p class="text-xs text-[#55626E] leading-relaxed">※お問い合わせ・探索リクエストの送信は無料です（自動課金なし）。運営母体のマイスト株式会社（RELAY運営事務局）が内容を確認し、条件に合う候補案件や進行プランをご案内します。</p>
      <button type="submit" ${st.busy?'disabled':''} class="w-full py-3 r-btn-primary text-sm font-semibold disabled:opacity-50">${st.busy?'送信中...':btnLabel}</button>
    </form>`;
}

function renderSearchSortBar(showPriceSort = false) {
  return `
    <div class="flex flex-col sm:flex-row gap-2 mt-4">
      <input value="${esc(st.searchQ)}" oninput="st.searchQ=this.value;renderMain()" placeholder="キーワードで検索..." class="flex-1 px-3 py-2 r-input text-sm"/>
      <select onchange="st.sortBy=this.value;renderMain()" class="px-3 py-2 r-input text-xs">
        <option value="new" ${st.sortBy==='new'?'selected':''}>新着順</option>
        <option value="likes" ${st.sortBy==='likes'?'selected':''}>スキ数順</option>
        ${showPriceSort ? `<option value="price_asc" ${st.sortBy==='price_asc'?'selected':''}>価格が安い順</option><option value="price_desc" ${st.sortBy==='price_desc'?'selected':''}>価格が高い順</option>` : ''}
      </select>
    </div>`;
}

function renderSampleNoticeBanner() {
  return `
    <div class="mt-8 pt-6 border-t border-[#DCE2DE] mb-3">
      <div class="r-card-sub px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div class="flex items-center gap-2">
          <span class="px-1.5 py-0.5 r-badge-sample f-mono text-[10px] font-semibold">SAMPLE · 架空の記入例</span>
          <span class="font-semibold text-[#101D2B]">掲載形式・粒度の見本（架空のモデルケース）</span>
        </div>
        <span class="text-[#55626E]">※以下は出品時の記載レベルを示す記入例です。実際の購入・オファーは上の「実案件」または法人探索リクエストから行えます</span>
      </div>
    </div>`;
}

function renderEmptyLiveState(kindTitle, submitType, hasSamplesBelow) {
  return `
    <div class="r-card p-5 sm:p-6 border-l-4 border-l-[#1C8A68] space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="px-2 py-0.5 bg-[#EEF5F2] text-[#1C8A68] f-mono text-[10px] font-semibold rounded-[2px]">INITIAL LISTINGS &amp; REQUESTS</span>
        <span class="text-xs text-[#55626E]">運営：マイスト株式会社 RELAY事務局</span>
      </div>
      <h3 class="f-serif text-base font-bold text-[#101D2B]">現在、初期掲載の「${esc(kindTitle)}」実案件を募集・個別マッチング中です</h3>
      <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">
        ${hasSamplesBelow
          ? '公開中の実案件はまだ0件です。すぐ下の「SAMPLE（架空の記入例）」にて、実際の公開画面や取引条件の粒度をご確認いただけます。'
          : '現在、公開条件を満たす実案件の準備・選考を進めております（サンプル表示OFF設定中）。'}
        探している事業資産や検証テーマがある法人様は、掲載前の個別探索リクエストを無料でお送りいただけます。
      </p>
      <div class="flex flex-wrap gap-2 pt-1 text-xs">
        <button type="button" onclick="openCorpRequest('【買い手リクエスト】欲しい事業資産（コード・レシピ・検証資料）の探索・紹介相談')" class="px-4 py-2.5 r-btn-navy">欲しい資産・テーマを事務局にリクエスト（法人相談） →</button>
        <button type="button" onclick="go('submit',{submitType:'${submitType}'})" class="px-4 py-2.5 r-btn-primary">＋ 第1号案件として無料出品する</button>
        <a href="guide.html" class="px-3.5 py-2.5 r-btn-outline">出品ガイド・記入例を見る</a>
      </div>
    </div>`;
}

function insertSubmitSkeleton() {
  if (st.submitType === 'idea') {
    const pitch = document.getElementById('s-i-pitch');
    const core = document.getElementById('s-i-core');
    const budget = document.getElementById('s-i-budget');
    if (budget && !budget.value.trim()) budget.value = '企画買取 ¥200,000 または 共同開発スポンサー＋ロイヤリティ5%';
    if (pitch && !pitch.value.trim()) pitch.value = '【誰のどんな課題か】\n\n【現場ヒアリング・調査で分かった事実】\n\n【解決アプローチの概要（公開可能な範囲）】\n';
    if (core && !core.value.trim()) core.value = '【NDA保護・具体的な仕組み／技術構成】\n1. \n2. \n\n【収益モデル・単価試算】\n\n【現在の試作・検証状況と企業に求める役割】\n';
  } else if (st.submitType === 'part') {
    const sum = document.getElementById('s-p-sum');
    const items = document.getElementById('s-p-items');
    const sav = document.getElementById('s-p-saving');
    if (sav && !sav.value.trim()) sav.value = 'ゼロから開発・調査する場合に比べ約2ヶ月分の工数を短縮想定';
    if (sum && !sum.value.trim()) sum.value = '【稼働・検証実績】\n\n【買い手企業の転用メリット・そのまま使える範囲】\n\n【買い手側で差し替え・追加改修が必要な前提】\n';
    if (items && !items.value.trim()) items.value = '本番データ・ファイル一式\n設定・導入手順書ドキュメント一式\n合意した検収期間内の動作確認サポート';
  } else {
    const free = document.getElementById('s-r-free');
    const cause = document.getElementById('s-r-cause');
    const lesson = document.getElementById('s-r-lesson');
    if (free && !free.value.trim()) free.value = '【立ち上げた事業の概要と初期投資】\n\n【うまくいった点・通用した資産（数値）】\n\n【撤退を決断したタイミングと背景】\n';
    if (cause && !cause.value.trim()) cause.value = '【損益分岐に届かなかった構造的要因（客単価・CPA・固定費など）】\n\n【どの判断を誤ったか・やり直すならどう設計するか】\n';
    if (lesson && !lesson.value.trim()) lesson.value = '既存販路を持つ企業が転用すれば初期獲得コストを抑えて再現可能';
  }
  saveSubmitDraft(st.submitType);
  notify('記入用の見出し枠を挿入しました（すでに入力済みの欄は上書きしていません）。');
}

function applyGuidePrefillIfAny() {
  if (st.sec !== 'submit') return;
  let raw = null;
  try { raw = localStorage.getItem(GUIDE_PREFILL_KEY); } catch (_) {}
  if (!raw) {
    // ガイドからのプリフィルがなければ、保存済みの下書きを自動復元
    const restored = restoreSubmitDraft(st.submitType);
    if (!restored && st.submitType === 'idea') syncMinorByAttr();
    return;
  }
  try {
    const data = JSON.parse(raw);
    if (data?.type && ['idea','part','report'].includes(data.type) && st.submitType !== data.type) {
      st.submitType = data.type;
      renderMain();
      return;
    }
    try { localStorage.removeItem(GUIDE_PREFILL_KEY); } catch (_) {}
    const fields = data?.fields || {};
    Object.entries(fields).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = Boolean(val);
      else el.value = String(val ?? '');
    });
    if (data?.type === 'part' && fields['s-p-price']) {
      st.submitPricePreview = Number(fields['s-p-price']) || 80000;
      const feeEl = document.getElementById('live-part-fee');
      const netEl = document.getElementById('live-part-net');
      if (feeEl) feeEl.textContent = '¥' + calcPartFee(st.submitPricePreview).toLocaleString();
      if (netEl) netEl.textContent = '¥' + Math.max(0, st.submitPricePreview - calcPartFee(st.submitPricePreview)).toLocaleString();
    }
    if (st.submitType === 'idea') syncMinorByAttr();
    saveSubmitDraft(st.submitType);
    notify('使い方ガイドのテンプレートをフォームに自動入力しました。内容をあなたの案件に合わせて書き換えてください。');
  } catch (_) {
    try { localStorage.removeItem(GUIDE_PREFILL_KEY); } catch (__) {}
  }
}
// =========================================================================
// 10. MAIN PAGE RENDERER (ALL 15 SCREENS)
// =========================================================================
function renderMain() {
  const app = document.getElementById('app');
  if (!app) return;
  const vReports = visibleList(st.reports).filter(r => r.isPublished !== false);
  const vAssets = visibleList(st.assets);
  const vIdeas = visibleList(st.ideas);
  const freeNow = isSystemFreePeriod();

  // 1. HOME
  if (st.sec === 'home') {
    app.innerHTML = `
      <div class="w-full space-y-12 sm:space-y-16 pb-8">

        <!-- 1. HERO -->
        <section class="rounded-[10px] bg-gradient-to-br from-[#F4F9F6] via-white to-[#EAF3EE] border border-[#D8E5DF] px-5 py-8 sm:px-12 sm:py-16 lg:px-16 space-y-8">
          <div class="max-w-4xl space-y-5 sm:space-y-6">
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="px-2.5 py-1 bg-[#101D2B] text-white font-semibold rounded-[3px]">運営：マイスト株式会社</span>
              <span class="px-2.5 py-1 bg-white border border-[#CFE0D8] text-[#1C8A68] font-semibold rounded-[3px]">事業資産の再活用・撤退検証・次世代共創</span>
              <span class="px-2.5 py-1 bg-[#EEF5F2] border border-[#1C8A68] text-[#0E241E] f-mono text-[11px] font-semibold rounded-[3px]">Stripe Connect 自動送金対応</span>
            </div>

            <h1 class="f-serif text-2xl sm:text-5xl font-bold text-[#111D1A] leading-[1.4] sm:leading-[1.35] tracking-tight">
              眠っている事業資産を、次の事業の出発点に。<br/>
              消えていく知見と発想を、<span class="text-[#1C8A68]">次の挑戦者</span>へ。
            </h1>

            <p class="text-sm sm:text-base text-[#33403C] leading-[1.95]">
              休止・撤退した事業の<strong>コード・LP・レシピ・検証データ</strong>を、開発費と立ち上げ期間を減らしたい企業へ。学生・個人の<strong>未公開アイデア</strong>を、新しい着眼点を求める法人へ。<strong class="text-[#111D1A] font-semibold">マイスト株式会社</strong>が掲載整理から電磁的NDA・親権者同意確認・検収エスクロー自動送金（検収期間3〜60日設定可）まで責任を持って支援します。
            </p>

            <div class="flex flex-col sm:flex-row flex-wrap gap-2.5 sm:gap-3 pt-1">
              <button type="button" onclick="go('market')" class="px-5 py-3.5 bg-[#1C8A68] hover:bg-[#156B50] text-white text-sm font-semibold rounded-[5px] inline-flex items-center justify-between sm:justify-start gap-3 transition-colors">
                <span>事業資産（パーツ）を探す</span>
                <span class="f-mono text-xs">→</span>
              </button>
              <button type="button" onclick="go('howto')" class="px-5 py-3.5 bg-[#0E241E] hover:bg-[#17382F] text-white text-sm font-medium rounded-[5px] inline-flex items-center justify-between sm:justify-start gap-3 transition-colors">
                <span>取引の進め方・安全＆FAQを見る</span>
                <span class="f-mono text-xs">→</span>
              </button>
              <button type="button" onclick="go('submit')" class="px-5 py-3.5 bg-white hover:bg-[#F4F9F6] text-[#111D1A] border border-[#101D2B] text-sm font-semibold rounded-[5px] inline-flex items-center justify-between sm:justify-start gap-3 transition-colors">
                <span>＋ 無料で出品する（AI支援つき）</span>
                <span class="f-mono text-xs text-[#1C8A68]">→</span>
              </button>
              <button type="button" onclick="document.getElementById('my-thought')?.scrollIntoView({behavior:'smooth'})" class="px-4 py-3.5 bg-white/80 hover:bg-white text-[#465550] border border-[#CFE0D8] text-xs sm:text-sm font-medium rounded-[5px] inline-flex items-center justify-between sm:justify-start gap-2 transition-colors">
                <span>創業の思いを読む</span>
                <span class="f-mono text-xs">↓</span>
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3 pt-6 border-t border-[#D4E3DC] text-xs">
            <div class="bg-white/90 border border-[#D4E3DC] rounded-[6px] p-4 space-y-1">
              <div class="font-bold text-[#1C8A68]">開発・調査コストを減らしたい企業</div>
              <p class="text-[#33403C] leading-relaxed">検証済みのコード・レシピ・調査資料を¥30,000〜購入可能。検収期間保護（3〜60日設定可）＆欲しい資産の個別探索にも対応。</p>
            </div>
            <div class="bg-white/90 border border-[#D4E3DC] rounded-[6px] p-4 space-y-1">
              <div class="font-bold text-[#101D2B]">休止・撤退資産を持つ企業・個人</div>
              <p class="text-[#33403C] leading-relaxed">使わなくなった開発物や検証データを定型条件で出品し収益化。検収完了後にStripe Connectで自動送金されます。</p>
            </div>
            <div class="bg-white/90 border border-[#D4E3DC] rounded-[6px] p-4 space-y-1">
              <div class="font-bold text-[#101D2B]">学生・個人開発者 ＆ 共創スポンサー企業</div>
              <p class="text-[#33403C] leading-relaxed">電磁的NDAと親権者同意2段階ゲート（＋保護者名義KYC/口座）で安全に共創。企業側の課題テーマ公募も可能です。</p>
            </div>
          </div>
        </section>

        <!-- 2. 取引の進め方ダイジェスト（新規追加） -->
        ${renderHomeHowToDigest()}

        <!-- 3. RELAYの3つの柱 -->
        <section class="space-y-4">
          <div class="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <div class="f-mono text-xs text-[#1C8A68] font-semibold tracking-widest">3 CORE SERVICES</div>
              <h2 class="f-serif text-xl sm:text-2xl font-bold text-[#111D1A] mt-1">目的に合わせて利用できる、3つの機能。</h2>
            </div>
            <div class="flex items-center gap-4 text-xs font-semibold">
              <a href="guide.html" class="text-[#101D2B] hover:underline">使い方・出品実例ガイド →</a>
              <button type="button" onclick="go('overview')" class="text-[#1C8A68] hover:underline">サービス概要・新着一覧へ →</button>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div onclick="go('market')" class="r-card p-5 sm:p-6 hover:border-[#1C8A68] cursor-pointer transition-colors flex flex-col justify-between gap-4 border-t-4 border-t-[#1C8A68]">
              <div class="space-y-2">
                <span class="f-mono text-[11px] text-[#1C8A68] font-semibold">01 · 再利用できる事業資産の売買</span>
                <h3 class="f-serif text-lg font-bold text-[#101D2B]">解体パーツ取引所</h3>
                <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">本番稼働したソースコード、薬事確認済LP、レシピ・仕入先、広告検証DBなどを権利形態・引き継ぎ範囲を明示して売買。ゼロから作る費用と時間を圧縮できます。</p>
              </div>
              <span class="text-xs font-semibold text-[#1C8A68]">事業資産（パーツ）一覧を見る →</span>
            </div>
            <div onclick="go('reports')" class="r-card p-5 sm:p-6 hover:border-[#101D2B] cursor-pointer transition-colors flex flex-col justify-between gap-4 border-t-4 border-t-[#101D2B]">
              <div class="space-y-2">
                <span class="f-mono text-[11px] text-[#55626E] font-semibold">02 · 事業撤退・検証レポート</span>
                <h3 class="f-serif text-lg font-bold text-[#101D2B]">検死レポート図書館</h3>
                <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">「なぜ事業は終わったのか」「それでも何の資産が通用したのか」を月次PL実数とともに記録。新規事業の事前検証や、関連パーツの購入判断材料になります。</p>
              </div>
              <span class="text-xs font-semibold text-[#101D2B]">撤退・検死レポートを見る →</span>
            </div>
            <div onclick="go('ideas')" class="r-card p-5 sm:p-6 hover:border-[#101D2B] cursor-pointer transition-colors flex flex-col justify-between gap-4 border-t-4 border-t-[#D69B4B]">
              <div class="space-y-2">
                <span class="f-mono text-[11px] text-[#8A5A14] font-semibold">03 · 学生・個人と企業の共創プロジェクト</span>
                <h3 class="f-serif text-lg font-bold text-[#101D2B]">次世代アイデア共創市場</h3>
                <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">高校生・高専生・大学生・個人の未公開企画を審査済法人へNDA保護下で開示。企画買取・共同開発のほか、企業側の課題テーマ公募にも対応します。</p>
              </div>
              <span class="text-xs font-semibold text-[#101D2B]">共創アイデア一覧を見る →</span>
            </div>
          </div>
        </section>

        <!-- 4. 運営会社：マイスト株式会社について -->
        <section id="about-myst" class="scroll-mt-24 rounded-[10px] bg-[#EEF5F2] border border-[#D4E3DC] px-5 py-8 sm:px-12 sm:py-12 lg:px-16">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div class="lg:col-span-6 space-y-4">
              <div class="f-mono text-xs text-[#1C8A68] font-semibold tracking-widest">OPERATED BY MYST CO., LTD.</div>
              <h2 class="f-serif text-2xl sm:text-3xl font-bold text-[#111D1A] leading-snug">
                運営主体「マイスト株式会社」が、<br class="hidden sm:inline"/>法人取引の安全と進行を管理します。
              </h2>
              <p class="text-sm sm:text-[15px] text-[#33403C] leading-[1.95]">
                RELAY は、<strong class="text-[#111D1A] font-semibold">マイスト株式会社</strong>が公式事業として運営主体を担い、同社取締役の稲垣聡太（高校2年生）が事業発起人として推進するプラットフォームです。法人実名審査、3年間有効の電磁的NDA監査ログ、18歳未満出品の親権者同意2段階ゲート＆保護者名義KYC、Stripe Connectによる検収エスクロー・自動送金まで、企業様が安心して取引できる体制を整えています。
              </p>
              <div class="pt-1 flex flex-wrap gap-2.5">
                <a href="https://mystj.co.jp/" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-5 py-3 bg-[#0E241E] hover:bg-[#1C8A68] text-white text-xs sm:text-sm font-medium rounded-[5px] transition-colors">
                  <span>運営会社：マイスト株式会社 公式HP</span>
                  <span class="f-mono text-xs">↗</span>
                </a>
                <a href="legal.html" class="inline-flex items-center gap-2 px-4 py-3 bg-white hover:bg-[#F6F7F5] text-[#101D2B] border border-[#CFE0D8] text-xs sm:text-sm font-medium rounded-[5px] transition-colors">
                  <span>セキュリティ・法務体制を見る →</span>
                </a>
              </div>
            </div>

            <div class="lg:col-span-6 bg-white/95 border border-[#D4E3DC] rounded-[8px] p-5 sm:p-7">
              <dl class="divide-y divide-[#E4ECE8] text-sm">
                <div class="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt class="text-xs font-semibold text-[#55645F]">運営会社（契約主体）</dt>
                  <dd class="sm:col-span-2 font-bold text-[#111D1A]">マイスト株式会社（RELAY運営事務局）</dd>
                </div>
                <div class="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt class="text-xs font-semibold text-[#55645F]">所在地</dt>
                  <dd class="sm:col-span-2 text-xs sm:text-sm text-[#111D1A]">〒334-0073 埼玉県川口市赤井1283</dd>
                </div>
                <div class="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt class="text-xs font-semibold text-[#55645F]">事業責任者</dt>
                  <dd class="sm:col-span-2 text-[#111D1A]">取締役 稲垣 聡太</dd>
                </div>
                <div class="py-3 grid grid-cols-1 sm:grid-cols-3 gap-1">
                  <dt class="text-xs font-semibold text-[#55645F]">取引保護・決済</dt>
                  <dd class="sm:col-span-2 text-xs text-[#33403C]">法人実名審査 ／ 電磁的NDA足跡記録 ／ 検収期間自由設定（3〜60日） ／ Stripe Connect自動送金（カード・銀行振込対応）</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <!-- 5. 創業の思い -->
        <section id="my-thought" class="scroll-mt-24 px-1 sm:px-4">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            <div class="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
              <div class="space-y-2.5">
                <div class="f-mono text-xs text-[#1C8A68] font-semibold tracking-widest">FOUNDER'S MESSAGE</div>
                <h2 class="f-serif text-2xl sm:text-3xl font-bold text-[#111D1A] leading-snug">
                  この場所を作った<br/>自分の思い。
                </h2>
              </div>

              <p class="text-xs sm:text-sm text-[#55645F] leading-[1.9]">
                小さな頃からの「アイデアを形にしたい」という気持ちと、世の中から良い事業資産やアイデアが消えていくことへの違和感が出発点です。
              </p>

              <div class="pt-5 border-t border-[#DCE2DE] space-y-1">
                <div class="text-xs text-[#1C8A68] font-semibold">マイスト株式会社 取締役（高校2年生）</div>
                <div class="f-serif text-lg font-bold text-[#111D1A]">稲垣 聡太</div>
              </div>
            </div>

            <div class="lg:col-span-8 relative space-y-10 sm:space-y-12">
              <span aria-hidden="true" class="absolute left-[5px] top-2 bottom-2 w-[2px] bg-[#CFE0D8]"></span>

              <div class="relative pl-7 sm:pl-10 space-y-2.5">
                <span class="absolute left-0 top-[5px] w-[12px] h-[12px] rounded-full bg-[#1C8A68] ring-4 ring-[#F6F7F5]"></span>
                <div class="text-xs font-semibold text-[#1C8A68]">若いうちから、ビジネスを身近に</div>
                <h3 class="f-serif text-lg sm:text-xl font-bold text-[#111D1A]">アイデアを形にする体験を、もっと若い世代へ</h3>
                <p class="text-sm sm:text-[15px] text-[#33403C] leading-[2]">
                  自分は小さい頃から、いろいろなアイデアを考えることが好きでした。けれど、それを実際に形にしようとすると、学生や個人の力だけでは届かない壁があると感じてきました。もっと若いときからビジネスを遠い世界の話にせず、自分の発想が社会とつながる手応えを身近に感じてほしいと思っています。
                </p>
              </div>

              <div class="relative pl-7 sm:pl-10 space-y-2.5">
                <span class="absolute left-0 top-[5px] w-[12px] h-[12px] rounded-full bg-[#1C8A68] ring-4 ring-[#F6F7F5]"></span>
                <div class="text-xs font-semibold text-[#1C8A68]">無くしてしまうのは、もったいない</div>
                <h3 class="f-serif text-lg sm:text-xl font-bold text-[#111D1A]">大企業で消える事業資産や企画は、別の企業の武器になる</h3>
                <p class="text-sm sm:text-[15px] text-[#33403C] leading-[2]">
                  企業の事業方針や既存事業との兼ね合いによって、本当は価値があるはずの開発物・検証データ・アイデアが世の中から消えていってしまう現実があります。でも、それは別の企業や中小企業にとっては開発期間やコストを大きく減らせる武器になり得ます。<strong class="text-[#111D1A] font-semibold">それをそのまま無くしてしまうのは、あまりにもったいない。</strong>
                </p>
              </div>

              <div class="relative pl-7 sm:pl-10 space-y-2.5">
                <span class="absolute left-0 top-[5px] w-[12px] h-[12px] rounded-full bg-[#1C8A68] ring-4 ring-[#F6F7F5]"></span>
                <div class="text-xs font-semibold text-[#1C8A68]">次へ渡していく仕組み</div>
                <h3 class="f-serif text-lg sm:text-xl font-bold text-[#111D1A]">マイスト株式会社の運営責任のもと、次世代へつなぐ</h3>
                <p class="text-sm sm:text-[15px] text-[#33403C] leading-[2]">
                  終わった事業の検証記録も、使われなくなった事業資産も、若い世代が温めてきた企画も、一度きりで終わらせず次の挑戦者へ渡していく。マイスト株式会社の正式事業として責任を持って運営し、世代や会社の規模を越えて次へつながる場所にしていきます。
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- 6. 最下部・各ページへの案内帯 -->
        <section class="rounded-[10px] bg-[#0E241E] text-white px-5 py-8 sm:px-12 sm:py-10">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div class="space-y-1">
              <div class="f-mono text-[11px] text-[#6EE0B5] tracking-widest">START ON RELAY</div>
              <h2 class="f-serif text-xl sm:text-2xl font-bold">案件の閲覧・法人探索リクエスト・無料出品はこちら</h2>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs sm:text-sm">
              <button type="button" onclick="go('market')" class="px-3.5 py-3 bg-white text-[#0E241E] hover:bg-[#EEF5F2] rounded-[5px] text-left font-semibold transition-colors">事業資産を探す →</button>
              <button type="button" onclick="go('reports')" class="px-3.5 py-3 bg-white/10 hover:bg-white/20 rounded-[5px] text-left transition-colors">撤退・検死録 →</button>
              <button type="button" onclick="go('ideas')" class="px-3.5 py-3 bg-white/10 hover:bg-white/20 rounded-[5px] text-left transition-colors">共創アイデア →</button>
              <button type="button" onclick="go('corporate')" class="px-3.5 py-3 bg-[#E5C896] text-[#101D2B] hover:opacity-95 rounded-[5px] text-left font-semibold transition-opacity">法人相談・探索 →</button>
              <button type="button" onclick="go('howto')" class="px-3.5 py-3 bg-white/10 hover:bg-white/20 rounded-[5px] text-left transition-colors">取引の進め方・FAQ →</button>
              <a href="guide.html" class="px-3.5 py-3 bg-white/10 hover:bg-white/20 rounded-[5px] text-left transition-colors">使い方・出品例 →</a>
              <button type="button" onclick="go('pricing')" class="px-3.5 py-3 bg-white/10 hover:bg-white/20 rounded-[5px] text-left transition-colors">料金・手数料 →</button>
              <button type="button" onclick="go('submit')" class="px-3.5 py-3 bg-[#1C8A68] hover:bg-[#156B50] rounded-[5px] text-left font-semibold transition-colors">＋ 無料で出品 →</button>
            </div>
          </div>
        </section>

      </div>`;
  }

  // 1-B. HOWTO PAGE (#howto：取引の進め方・安心ポイント・手数料スケジュール・FAQ専用ページ)
  else if (st.sec === 'howto') {
    app.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-6">
        <section class="r-card p-6 sm:p-9 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="f-mono text-xs text-[#1C8A68] font-bold">HOW TO TRADE · ESCROW &amp; AUTO-PAYOUT GUIDE</span>
            <button type="button" onclick="copyShareUrl('howto')" class="px-3 py-1.5 r-btn-outline text-xs">このガイドURLをコピー</button>
          </div>
          <h1 class="f-serif text-2xl sm:text-3xl font-bold text-[#101D2B] leading-snug">取引の進め方・安心ポイント・よくある質問（FAQ）</h1>
          <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">条件合意からStripe Checkoutによるエスクロー決済、合意した検収期間（3〜60日自由設定）、Stripe Connectによる出品者口座への自動送金まで、RELAYでの安全な取引手順をすべてまとめています。</p>
        </section>
        ${renderHowToGuideContent(false)}
      </div>`;
  }

  // 2. OVERVIEW
  else if (st.sec === 'overview') {
    app.innerHTML = `
      <div class="space-y-8">
        <section class="r-card p-5 sm:p-10">
          <div class="max-w-3xl">
            <div class="flex flex-wrap items-center gap-2">
              <span class="f-mono text-[11px] text-[#1C8A68] font-semibold tracking-wider">RELAY · SERVICE OVERVIEW（運営：マイスト株式会社）</span>
              <span class="px-2 py-0.5 r-badge-gold f-mono text-[10px] font-semibold">創設パートナー先着100社（残${st.siteSettings.pro_remaining_slots}社）</span>
            </div>
            <h1 class="f-serif text-2xl sm:text-4xl font-bold text-[#101D2B] mt-3 leading-snug">「なぜ終わったか」を知り、「使える資産」を次の事業へ活かす。</h1>
            <p class="text-sm sm:text-base text-[#55626E] mt-3 leading-relaxed">撤退・休止事業の検証レポート、そのまま開発や検証の短縮に使える事業資産（解体パーツ）、学生・個人の未公開アイデアを一つの基盤に集約。買い手企業のコスト削減と、売り手・提案者の正当な対価獲得を両立します。</p>
            <div class="flex flex-col sm:flex-row flex-wrap gap-2.5 mt-6">
              <button onclick="go('market')" class="px-5 py-3 r-btn-primary text-sm text-center">解体パーツ（事業資産）を見る →</button>
              <button onclick="go('howto')" class="px-5 py-3 r-btn-navy text-sm text-center">取引の進め方・FAQを見る</button>
              <button onclick="go('submit')" class="px-5 py-3 r-btn-outline text-sm text-center">＋ 無料で出品する</button>
              <a href="guide.html" class="px-5 py-3 bg-[#EEF5F2] border border-[#1C8A68] text-[#0E241E] rounded-[4px] font-semibold text-sm text-center hover:bg-[#E1EFE9] transition-colors">出品例ガイド →</a>
            </div>
          </div>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8 pt-6 border-t border-[#DCE2DE]">
            <button onclick="go('market')" class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] hover:border-[#1C8A68] rounded-[4px] text-left transition-colors"><span class="text-xs text-[#55626E] block">解体パーツ（事業資産）</span><span class="f-mono text-lg font-semibold text-[#101D2B]">${vAssets.length} 件</span></button>
            <button onclick="go('reports')" class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] hover:border-[#101D2B] rounded-[4px] text-left transition-colors"><span class="text-xs text-[#55626E] block">検死レポート（撤退検証）</span><span class="f-mono text-lg font-semibold text-[#101D2B]">${vReports.length} 件</span></button>
            <button onclick="go('ideas')" class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] hover:border-[#1C8A68] rounded-[4px] text-left transition-colors"><span class="text-xs text-[#55626E] block">次世代アイデア（共創）</span><span class="f-mono text-lg font-semibold text-[#1C8A68]">${vIdeas.length} 企画</span></button>
            <button onclick="go('corporate')" class="p-3.5 bg-[#F2F4F2] border border-[#DCE2DE] hover:border-[#101D2B] rounded-[4px] text-left transition-colors"><span class="text-xs text-[#101D2B] font-medium block">買い手探索・公募相談</span><span class="text-sm font-bold text-[#1C8A68] block mt-0.5">無料リクエスト受付中</span></button>
          </div>
        </section>

        ${renderAnnouncementsCompact(3)}

        <section class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="r-card p-6 space-y-3">
            <span class="f-mono text-[11px] text-[#1C8A68] font-semibold">FOR BUYERS &amp; SPONSORS</span>
            <h2 class="f-serif text-lg font-bold text-[#101D2B]">買い手・共創企業が予算を活かせる理由</h2>
            <ul class="space-y-2 text-sm text-[#55626E]">
              <li>・<strong class="text-[#101D2B]">開発費・期間の圧縮：</strong>稼働実績のあるコード・LP・レシピ・調査DBを定型条件つきで取得</li>
              <li>・<strong class="text-[#101D2B]">検証の無駄を削減：</strong>撤退事業の月次PLと敗因を読んでから関連資産や新規事業を判断可能</li>
              <li>・<strong class="text-[#101D2B]">個別探索・テーマ公募：</strong>欲しい資産のリクエストや、自社課題テーマでの企画募集にも対応</li>
            </ul>
            <div class="pt-1 flex flex-wrap gap-4 text-xs font-semibold">
              <button onclick="go('corporate')" class="text-[#1C8A68] hover:underline">法人向けメニュー・探索リクエストへ →</button>
              <button onclick="go('pricing')" class="text-[#101D2B] hover:underline">料金・手数料を見る →</button>
            </div>
          </div>
          <div class="r-card p-6 space-y-3">
            <span class="f-mono text-[11px] text-[#55626E] font-semibold">FOR SELLERS &amp; CREATORS</span>
            <h2 class="f-serif text-lg font-bold text-[#101D2B]">売り手企業・学生・個人出品者のメリット</h2>
            <ul class="space-y-2 text-sm text-[#55626E]">
              <li>・<strong class="text-[#101D2B]">出品無料＆AI作成補助：</strong>3問に答えるだけで公開／非公開を仕分けた商品説明を作成</li>
              <li>・<strong class="text-[#101D2B]">盗用防止＆未成年保護：</strong>法人実名審査×電磁的NDA×閲覧足跡ログ×親権者同意2段階ゲート</li>
              <li>・<strong class="text-[#101D2B]">明確な検収＆自動送金：</strong>合意した検収期間（3〜60日）の完了後、Stripe Connect経由で登録口座へ自動振込</li>
            </ul>
            <div class="pt-1 flex flex-wrap gap-4 text-xs font-semibold">
              <button onclick="go('submit')" class="text-[#101D2B] hover:underline">無料出品デスクを開く →</button>
              <button onclick="go('howto')" class="text-[#1C8A68] hover:underline">取引の流れ・自動送金を見る →</button>
            </div>
          </div>
        </section>

        ${renderHomeHowToDigest()}

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-7">
          <div class="space-y-3">
            <div class="flex justify-between items-center pb-2 border-b border-[#DCE2DE]"><h2 class="f-serif text-base font-bold text-[#101D2B]">事業資産（解体パーツ）の掲載例・新着</h2><button onclick="go('market')" class="text-xs text-[#1C8A68] font-medium">すべて見る →</button></div>
            ${vAssets.slice(0,3).map((p,i) => `
              <article onclick="openDrawer('part','${p.id}')" class="r-card p-4 hover:border-[#101D2B] cursor-pointer space-y-2 transition-colors">
                <div class="flex flex-wrap justify-between items-center gap-1 text-xs">
                  <span class="f-mono text-[#101D2B] font-semibold flex items-center gap-1.5">${sampleBadge(p)} ${esc(p.code)} · ${esc(p.cat)}</span>
                  <span class="f-mono font-bold text-[#1C8A68]">¥${Number(p.price).toLocaleString()}</span>
                </div>
                <h3 class="f-serif text-sm sm:text-base font-bold text-[#101D2B] leading-snug">${esc(p.title)}</h3>
                <p class="text-xs text-[#55626E] line-clamp-2">${esc(p.summary)}</p>
              </article>`).join('') || '<p class="text-xs text-[#55626E]">現在表示中の事業資産はありません。</p>'}
          </div>

          <div class="space-y-3">
            <div class="flex justify-between items-center pb-2 border-b border-[#DCE2DE]"><h2 class="f-serif text-base font-bold text-[#101D2B]">共創アイデアの掲載例・新着</h2><button onclick="go('ideas')" class="text-xs text-[#1C8A68] font-medium">すべて見る →</button></div>
            ${vIdeas.slice(0,3).map((x,i) => `
              <article onclick="openDrawer('idea','${x.id}')" class="r-card p-4 hover:border-[#1C8A68] cursor-pointer space-y-2 transition-colors">
                <div class="flex flex-wrap justify-between items-center gap-1 text-xs">
                  <span class="f-mono text-[#1C8A68] font-semibold flex items-center gap-1.5">${sampleBadge(x)} ${esc(x.code)} · ${esc(x.creator)} ${ratingBadge(x.authorId)}</span>
                  <button type="button" onclick="toggleLike(event,'idea','${x.id}')" class="f-mono px-2 py-0.5 border rounded-[4px] ${isLiked('idea',x.id)?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-[#F6F7F5] border-[#DCE2DE]'}">${isLiked('idea',x.id)?'♥':'♡'} ${likeCnt('idea',x.id,x.isSeed?28-i*5:0)}</button>
                </div>
                <h3 class="f-serif text-sm sm:text-base font-bold text-[#101D2B] leading-snug">${esc(x.title)}</h3>
                <div class="text-xs text-[#55626E] f-mono">${esc(x.terms)}</div>
              </article>`).join('') || '<p class="text-xs text-[#55626E]">現在表示中のアイデアはありません。</p>'}
          </div>
        </div>
      </div>`;
  }

  // 3. NEWS PAGE (#news)
  else if (st.sec === 'news') {
    app.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-6">
        <div class="flex flex-wrap justify-between items-end gap-3 border-b border-[#DCE2DE] pb-4">
          <div>
            <span class="f-mono text-xs text-[#1C8A68] font-semibold">ANNOUNCEMENTS &amp; POLICY</span>
            <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B] mt-1">お知らせ・今後の方針</h1>
          </div>
          <div class="flex gap-2">
            ${isAdmin() ? `<button onclick="go('admin',{adminTab:'news'})" class="px-3.5 py-2 r-btn-primary text-xs">＋ お知らせを配信・編集</button>` : ''}
            <button onclick="copyShareUrl('news')" class="px-3 py-2 r-btn-outline text-xs">URLコピー</button>
          </div>
        </div>

        <div class="r-card p-5 sm:p-6 ${freeNow ? 'border-[#1C8A68] bg-[#EEF5F2]/60' : 'bg-[#F6F7F5]'} space-y-2 text-xs sm:text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 ${freeNow ? 'bg-[#1C8A68]' : 'bg-[#55626E]'} text-white f-mono text-[10px] font-semibold rounded-[2px]">
              ${freeNow ? 'システム開始半年無料期間中' : '通常有料プラン期間'}
            </span>
            <span class="f-mono text-xs text-[#55626E]">開始日：${esc(st.siteSettings.launch_date)} ／ 会費無料終了日：${esc(st.siteSettings.free_until_date)}</span>
          </div>
          <p class="text-[#222C35] leading-relaxed">
            会費無料期間はシステム開始日（${esc(st.siteSettings.launch_date)}）から6ヶ月間（${esc(st.siteSettings.free_until_date)}まで）の固定期間です。なお、成約時の取引手数料および個別支援費は期間中も通常通り適用されます（<button type="button" onclick="go('pricing')" class="underline text-[#1C8A68] font-semibold">料金・手数料の詳細はこちら</button>）。
          </p>
        </div>

        <div class="space-y-4">
          ${st.announcements.length ? st.announcements.map(a => `
            <article class="r-card p-5 sm:p-7 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAE7] pb-2.5 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="f-mono text-[#55626E]">${esc(a.published_date)}</span>
                  <span class="px-2 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] text-[#101D2B] font-medium rounded-[2px]">${esc(a.category)}</span>
                  ${a.is_pinned ? `<span class="px-1.5 py-0.5 r-badge-gold f-mono text-[10px] font-semibold">固定</span>` : ''}
                </div>
              </div>
              <h2 class="f-serif text-base sm:text-xl font-bold text-[#101D2B] leading-snug">${esc(a.title)}</h2>
              <p class="text-sm text-[#222C35] leading-[1.9] whitespace-pre-line">${esc(a.body)}</p>
            </article>
          `).join('') : `<div class="r-card p-8 text-center text-sm text-[#55626E]">公開中のお知らせはまだありません。</div>`}
        </div>
      </div>`;
  }

  // 4. CORPORATE PAGE (#corporate)
  else if (st.sec === 'corporate') {
    app.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-8">
        <section class="r-card p-6 sm:p-10 space-y-4">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <span class="f-mono text-xs text-[#1C8A68] font-semibold">FOR CORPORATIONS · 運営：マイスト株式会社</span>
            <button onclick="copyShareUrl('corporate')" class="px-3 py-1.5 r-btn-outline text-xs">このページのURLをコピー</button>
          </div>
          <h1 class="f-serif text-2xl sm:text-3xl font-bold text-[#101D2B] leading-snug">開発・調査の立ち上げ負担を減らす「事業資産の調達」と、自社課題からの「共創公募」。</h1>
          <p class="text-sm sm:text-base text-[#55626E] leading-relaxed">公開中の案件からの購入・オファーだけでなく、<strong>「こうしたコード・レシピ・検証データを探している」という買い手リクエスト</strong>や、<strong>「自社の課題テーマを提示して提案を募るスポット公募」</strong>をマイスト株式会社 RELAY事務局が承ります。</p>
          <div class="flex flex-wrap gap-2.5 pt-2">
            <a href="#corp-form" class="px-5 py-3 r-btn-primary text-sm">資産探索・課題公募・導入を相談する ↓</a>
            <button onclick="go('partner')" class="px-5 py-3 r-btn-outline text-sm">創設パートナー100社特典を見る →</button>
            <button onclick="go('mypage',{authMode:'signup',authRole:'corporation'})" class="px-5 py-3 r-btn-navy text-sm">法人アカウントを無料登録 →</button>
          </div>
        </section>

        <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="r-card p-5 flex flex-col justify-between gap-4 border-t-4 border-t-[#1C8A68]">
            <div class="space-y-2">
              <span class="f-mono text-xs text-[#1C8A68] font-bold">01 · 買い手企業向け（調達・探索）</span>
              <h2 class="f-serif text-base font-bold text-[#101D2B]">事業資産の購入・探索リクエスト</h2>
              <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">ゼロから開発・調査する費用と期間を圧縮。公開一覧にない分野でも、必要な資産・予算・時期をお知らせいただければ候補案件の探索・打診を行います。</p>
            </div>
            <button type="button" onclick="openCorpRequest('【買い手リクエスト】欲しい事業資産（コード・レシピ・検証資料）の探索・紹介相談')" class="w-full py-2.5 r-btn-outline text-xs font-semibold text-[#1C8A68] border-[#1C8A68]">欲しい資産をリクエストする ↓</button>
          </div>

          <div class="r-card p-5 flex flex-col justify-between gap-4 border-t-4 border-t-[#101D2B]">
            <div class="space-y-2">
              <span class="f-mono text-xs text-[#101D2B] font-bold">02 · 共創スポンサー向け（課題公募）</span>
              <h2 class="f-serif text-base font-bold text-[#101D2B]">企業テーマでの企画公募・共創</h2>
              <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">公開アイデアへのNDA打診に加え、「自社が解決したいテーマ」を先に設定して学生・個人開発者から提案を募るスポット企画公募にも対応します。</p>
            </div>
            <button type="button" onclick="openCorpRequest('【共創スポンサー】自社課題テーマでの企画・アイデア公募（スポット公募相談）')" class="w-full py-2.5 r-btn-outline text-xs font-semibold">課題テーマ公募を相談する ↓</button>
          </div>

          <div class="r-card p-5 flex flex-col justify-between gap-4 border-t-4 border-t-[#D69B4B]">
            <div class="space-y-2">
              <span class="f-mono text-xs text-[#8A5A14] font-bold">03 · 売り手企業向け（資産収益化）</span>
              <h2 class="f-serif text-base font-bold text-[#101D2B]">休止・撤退資産の切り出し相談</h2>
              <p class="text-xs sm:text-sm text-[#55626E] leading-relaxed">社内で休止した開発コード、LP、食・農などのレシピや検証資料を、第三者が購入判断できる定型フォーマットへ整理して出品・収益化します。</p>
            </div>
            <button type="button" onclick="openCorpRequest('【売り手企業】休止・撤退事業の資産整理・切り出し出品のご相談')" class="w-full py-2.5 r-btn-outline text-xs font-semibold">休止資産の出品を相談する ↓</button>
          </div>
        </section>

        <section class="r-card p-6 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="f-serif text-lg font-bold text-[#101D2B]">法人向け会員プラン比較（Pro vs Enterprise）</h2>
            <span class="text-xs text-[#55626E]">※単発の探索相談・お問い合わせは無料登録前でも可能です</span>
          </div>
          <div class="tbl-wrap border border-[#DCE2DE] rounded-[4px]">
            <table class="w-full min-w-[540px] text-xs sm:text-sm text-left">
              <thead class="bg-[#F2F4F2] border-b border-[#DCE2DE] text-[#101D2B]"><tr><th class="p-3">項目</th><th class="p-3">Pro（法人標準プラン）</th><th class="p-3">Enterprise / 個別公募</th></tr></thead>
              <tbody class="divide-y divide-[#DCE2DE]">
                <tr><th class="p-3 bg-[#F6F7F5]">月額会費（税込）</th><td class="p-3 f-mono">${freeNow ? `<strong class="text-[#1C8A68]">${esc(st.siteSettings.free_until_date)}まで ¥0</strong><br>` : ''}定価 ¥14,800 / 月<br><strong class="text-[#1C8A68]">創設先着100社：¥9,800 / 月</strong></td><td class="p-3 f-mono font-bold text-[#101D2B]">${freeNow ? `<span class="text-[#1C8A68] block">${esc(st.siteSettings.free_until_date)}まで基本会費 ¥0</span>` : ''}月額 ¥49,800〜<br><span class="text-xs font-normal text-[#55626E]">（スポット公募・個別探索は別途お見積り）</span></td></tr>
                <tr><th class="p-3 bg-[#F6F7F5]">閲覧・購入権限</th><td class="p-3">全検死レポートPL・全価格帯パーツ購入・アイデアNDA開示（要法人実名審査）</td><td class="p-3">Pro全権限 ＋ 複数担当者アカウント発行</td></tr>
                <tr><th class="p-3 bg-[#F6F7F5]">探索・テーマ公募</th><td class="p-3">公開中案件へのオファー・買い手リクエスト送信</td><td class="p-3">自社課題テーマでの特設アイデア公募・選考進行支援</td></tr>
                <tr><th class="p-3 bg-[#F6F7F5]">決済・取引保護</th><td class="p-3" colspan="2">Stripe Checkout（カード／専用口座への銀行振込）または請求書払い ／ 3年間有効の電磁的NDA ／ 自由検収エスクロー（3〜60日） ／ 18歳未満案件の親権者同意確認</td></tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="r-card-sub p-6 space-y-3 text-sm">
          <h2 class="f-serif text-lg font-bold text-[#101D2B]">よくあるご質問（法人向け）</h2>
          <div class="space-y-2.5">
            <div class="bg-white p-4 border border-[#DCE2DE] rounded-[4px]"><strong class="text-[#101D2B]">Q. 欲しい分野の事業資産がまだ一覧にない場合でも相談できますか？</strong><p class="text-[#55626E] mt-1">はい。下のフォームで「【買い手リクエスト】欲しい事業資産の探索・紹介相談」を選び、用途・ご予算・希望時期をお知らせください。事務局ネットワークから該当資産の出品打診を行います。</p></div>
            <div class="bg-white p-4 border border-[#DCE2DE] rounded-[4px]"><strong class="text-[#101D2B]">Q. 登録すると自動的に有料課金されますか？</strong><p class="text-[#55626E] mt-1">いいえ。お問い合わせや無料期間中（${esc(st.siteSettings.free_until_date)}まで）のアカウント登録で自動課金されることはありません。有料期間移行時も本契約に同意いただくまで会費は発生しません。</p></div>
            <div class="bg-white p-4 border border-[#DCE2DE] rounded-[4px]"><strong class="text-[#101D2B]">Q. 高校生（18歳未満）との共創・契約リスクはどう管理されていますか？</strong><p class="text-[#55626E] mt-1">オファー到着後、チャット開放および交渉開始の前に、マイスト株式会社 RELAY運営事務局が親権者同意書の取得とご本人確認を行う2段階ゲートを必須としています。報酬受取も親権者名義KYC・口座で安全に行います。</p></div>
          </div>
        </section>

        <section id="corp-form" class="r-card border-[#101D2B] p-6 sm:p-8 space-y-4 scroll-mt-20">
          <div><span class="f-mono text-xs text-[#1C8A68] font-semibold">CORPORATE REQUEST &amp; INQUIRY</span><h2 class="f-serif text-xl font-bold text-[#101D2B] mt-1">法人相談・欲しい資産の探索リクエスト・創設枠先行登録</h2></div>
          ${renderCorporateForm('corporate', '法人相談・リクエストを送信する（無料） →')}
        </section>
      </div>`;
  }

  // 5. FOUNDING PARTNER PAGE (#partner)
  else if (st.sec === 'partner') {
    app.innerHTML = `
      <div class="max-w-4xl mx-auto space-y-6">
        <section class="r-card p-6 sm:p-9 space-y-4">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <div class="flex items-center gap-2">
              <span class="f-mono text-xs text-[#1C8A68] font-semibold">FOUNDING PARTNER</span>
              <span class="px-2 py-0.5 r-badge-gold f-mono text-[11px] font-semibold">先着100社限定 · 残り ${st.siteSettings.pro_remaining_slots} 社</span>
            </div>
            <button onclick="copyShareUrl('partner')" class="px-3 py-1.5 r-btn-outline text-xs">募集URLをコピー</button>
          </div>
          <h1 class="f-serif text-2xl sm:text-3xl font-bold text-[#101D2B] leading-snug">RELAY 創設パートナー企業募集（運営：マイスト株式会社）</h1>
          <p class="text-sm sm:text-base text-[#55626E] leading-relaxed">システム開始から半年間（${esc(st.siteSettings.free_until_date)}まで）は月額会費¥0でご利用いただけ、半年経過後の有料移行後もPro法人プラン（通常月額¥14,800）を<strong class="text-[#101D2B]">ご契約継続中ずっと月額¥9,800（税込）</strong>でご案内いたします。</p>
          <div class="pt-1 flex flex-wrap gap-2.5">
            <button onclick="go('mypage',{authMode:'signup',authRole:'corporation'})" class="px-5 py-2.5 r-btn-navy text-xs sm:text-sm">法人アカウントを作成する（創設枠希望） →</button>
            <a href="#partner-form" class="px-5 py-2.5 r-btn-outline text-xs sm:text-sm">まずは資料請求・探索リクエストを送る ↓</a>
          </div>
        </section>

        <section class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div class="r-card p-6 space-y-2.5">
            <h2 class="f-serif text-base font-bold text-[#101D2B]">創設パートナー6大特典</h2>
            <ul class="space-y-1.5 text-[#222C35]">
              <li>・半年無料期間終了後もProプランを<strong class="text-[#1C8A68]">月額¥9,800（税込）</strong>で利用可能</li>
              <li>・<strong class="text-[#101D2B]">契約継続中は創設価格を継続適用</strong></li>
              <li>・<strong class="text-[#101D2B]">欲しい事業資産・共創テーマの優先ヒアリング窓口</strong></li>
              <li>・<strong class="text-[#101D2B]">RELAY創設パートナー企業として掲載</strong>（ご希望制）</li>
              <li>・<strong class="text-[#101D2B]">新機能・新着案件の先行案内</strong></li>
              <li>・スポット課題公募実施時の優先サポート</li>
            </ul>
          </div>
          <div class="r-card-sub p-6 space-y-2.5">
            <h2 class="f-serif text-base font-bold text-[#101D2B]">適用条件・枠管理ルール</h2>
            <ul class="space-y-1.5 text-xs sm:text-sm text-[#55626E]">
              <li>・<strong class="text-[#101D2B]">自動課金なし：</strong>${esc(st.siteSettings.free_until_date)}までは月額会費無料であり、本契約同意まで自動課金されません（※成約時の取引手数料は通常適用）。</li>
              <li>・<strong class="text-[#101D2B]">先着100社限定：</strong>法人実名審査・契約成立順に先着100社で枠を締め切ります。</li>
              <li>・<strong class="text-[#101D2B]">再契約時の扱い：</strong>100社到達後の新規契約、および解約後の再契約は通常価格（月額¥14,800）となります。</li>
            </ul>
          </div>
        </section>

        <section id="partner-form" class="r-card p-6 sm:p-8 space-y-4">
          <h2 class="f-serif text-lg font-bold text-[#101D2B]">創設パートナー先行登録・ご相談フォーム（無料・自動課金なし）</h2>
          ${renderCorporateForm('founding_partner', '創設パートナー先行登録を送信する →')}
        </section>
      </div>`;
  }

  // 6. REPORTS
  else if (st.sec === 'reports') {
    const canFull = tier() !== 'free' || (freeNow && Boolean(st.user));
    if (!st.rId) {
      let list = vReports.filter(r => !st.searchQ || `${r.title} ${r.cat} ${r.lead}`.toLowerCase().includes(st.searchQ.toLowerCase()));
      if (st.sortBy === 'likes') list = [...list].sort((a,b) => likeCnt('report',b.id,20) - likeCnt('report',a.id,20));
      const { live, samples } = splitLiveAndSample(list);

      const renderRepCard = (r, i) => {
        const linkedPart = r.partId ? st.assets.find(p => String(p.id) === String(r.partId)) : null;
        return `
        <article onclick="go('reports',{rId:'${r.id}'})" class="r-card p-5 hover:border-[#101D2B] cursor-pointer space-y-2.5 transition-colors">
          <div class="flex flex-wrap justify-between gap-1 text-xs">
            <span class="f-mono text-[#55626E] flex flex-wrap items-center gap-1.5">${sampleBadge(r)} ${esc(r.code)} · ${esc(r.cat)} · ${esc(r.term)} ${ratingBadge(r.authorId)}</span>
            <span class="f-mono text-[#A63A3A] font-semibold">純損失 ${esc(r.loss)}</span>
          </div>
          <h2 class="f-serif text-base sm:text-lg font-bold text-[#101D2B]">${esc(r.title)}</h2>
          <p class="text-xs sm:text-sm text-[#55626E]">${esc(r.lead)}</p>
          ${linkedPart ? `<div class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#EEF5F2] border border-[#CFE0D8] rounded-[3px] text-[11px] text-[#0E241E]"><span>関連する再利用資産あり：</span><strong class="text-[#1C8A68]">${esc(linkedPart.code)}（¥${Number(linkedPart.price).toLocaleString()}）</strong></div>` : ''}
          <div class="pt-2 border-t border-[#DCE2DE] flex justify-between items-center text-xs">
            <button type="button" onclick="toggleLike(event,'report','${r.id}')" class="f-mono px-2.5 py-1 border rounded-[4px] ${isLiked('report',r.id)?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-[#F6F7F5] border-[#DCE2DE]'}">${isLiked('report',r.id)?'♥ スキ済':'♡ スキ'} ${likeCnt('report',r.id,r.isSeed?22-i*4:0)}</button>
            <span class="text-[#1C8A68] font-medium">検証本文・月次PLを読む →</span>
          </div>
        </article>`;
      };

      app.innerHTML = `
        <div class="mb-6 border-b border-[#DCE2DE] pb-4">
          <div class="flex flex-wrap justify-between items-end gap-2">
            <div>
              <span class="f-mono text-[11px] text-[#55626E] font-semibold">POSTMORTEM &amp; VALIDATION REPORTS</span>
              <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B] mt-0.5">検死レポート図書館（事業撤退・検証録）</h1>
              <p class="text-xs sm:text-sm text-[#55626E] mt-1">「なぜ事業は終わったのか」と「それでも何が通用したのか」を月次PLとともに記録。新規事業の事前検証や資産購入の判断材料に。</p>
            </div>
            <div class="flex items-center gap-2">
              <a href="guide.html#guide-report" class="px-3 py-2 r-btn-outline text-xs">書き方・例を見る</a>
              <button onclick="go('submit',{submitType:'report'})" class="px-4 py-2 r-btn-navy text-xs">＋ レポートを投稿</button>
            </div>
          </div>
          ${renderSearchSortBar(false)}
        </div>
        <div class="space-y-3.5">
          ${live.length ? live.map((r,i) => renderRepCard(r,i)).join('') : renderEmptyLiveState('検死レポート（事業撤退・検証録）', 'report', samples.length > 0)}
          ${samples.length ? `${renderSampleNoticeBanner()}${samples.map((r,i) => renderRepCard(r,i)).join('')}` : ''}
        </div>`;
    } else {
      const r = st.reports.find(x => x.id === st.rId) || st.reports[0];
      const isAuth = st.user && r.authorId === st.user.id;
      const linkedPart = r.partId ? st.assets.find(p => String(p.id) === String(r.partId)) : null;
      app.innerHTML = `
        <div class="max-w-3xl mx-auto">
          <div class="flex flex-wrap justify-between items-center gap-2 mb-4">
            <button onclick="go('reports')" class="text-xs sm:text-sm text-[#55626E] hover:text-[#101D2B]">← レポート一覧へ戻る</button>
            <div class="flex gap-2">
              <button onclick="copyShareUrl('reports/${r.id}')" class="px-3 py-1.5 r-btn-outline text-xs">URLコピー</button>
              <button type="button" onclick="toggleLike(event,'report','${r.id}')" class="f-mono text-xs px-3 py-1.5 border rounded-[4px] ${isLiked('report',r.id)?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-white border-[#DCE2DE]'}">${isLiked('report',r.id)?'♥ 保存済':'♡ スキ'}</button>
            </div>
          </div>
          <article class="r-card p-5 sm:p-8 space-y-5">
            ${r.isSeed ? `<div class="r-card-sub px-3.5 py-2.5 text-xs text-[#55626E] flex flex-wrap items-center gap-2"><span class="px-1.5 py-0.5 r-badge-sample f-mono text-[10px] font-semibold">SAMPLE · 架空の記入例</span><span>こちらは掲載形式と分析粒度を示す架空の記入例です。</span></div>` : ''}
            <div class="flex flex-wrap justify-between gap-2 text-xs border-b border-[#DCE2DE] pb-3"><span class="f-mono text-[#55626E] flex items-center gap-1.5">${sampleBadge(r)} ${esc(r.code)} · ${esc(r.cat)} · ${Number(r.views||0).toLocaleString()} PV</span><span class="f-mono text-[#A63A3A] font-semibold">純損失 ${esc(r.loss)}</span></div>
            <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B] leading-snug">${esc(r.title)}</h1>
            <p class="text-sm sm:text-base leading-[1.85] whitespace-pre-line">${esc(r.freeBody)}</p>
            ${renderPublicMediaBlock(r)}
            ${(canFull || isAuth || isAdmin()) && (r.proAnalysis || r.pl?.length || r.privatePdfPath) ? `
              <div class="pt-5 border-t border-[#DCE2DE] space-y-5">
                ${r.pl?.length ? `<div class="tbl-wrap border border-[#DCE2DE] rounded-[4px]"><table class="w-full min-w-[460px] text-xs f-mono"><thead class="bg-[#F2F4F2] border-b border-[#DCE2DE] text-[#101D2B]"><tr><th class="p-2.5 text-left">月</th><th class="p-2.5 text-right">売上</th><th class="p-2.5 text-right">原価</th><th class="p-2.5 text-right">固定費</th><th class="p-2.5 text-right">損益</th></tr></thead><tbody class="divide-y divide-[#DCE2DE]">${r.pl.map(row=>`<tr><td class="p-2.5">${esc(row[0])}</td><td class="p-2.5 text-right">${esc(row[1])}</td><td class="p-2.5 text-right">${esc(row[2])}</td><td class="p-2.5 text-right">${esc(row[3])}</td><td class="p-2.5 text-right font-semibold">${esc(row[4])}</td></tr>`).join('')}</tbody></table></div>` : ''}
                ${r.proAnalysis ? `<div class="p-4 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px] text-sm leading-relaxed whitespace-pre-line">${esc(r.proAnalysis)}</div>` : ''}
                ${r.privatePdfPath ? `<button type="button" onclick="openPrivatePdf('${esc(r.privatePdfPath)}')" class="inline-flex items-center gap-1.5 px-3.5 py-2 r-btn-navy text-xs">会員限定 PDF資料を開く ↗</button>` : ''}
              </div>
            ` : `<div class="p-5 r-card-sub border-[#101D2B] text-sm space-y-2.5"><div class="font-bold text-[#101D2B]">${freeNow ? '会費無料期間中：無料ログインすると月次PL実数・構造敗因パートを閲覧できます' : '月次PL実数・敗因分析はStandard（月額¥2,980）以上限定です'}</div><button onclick="go('${freeNow ? 'mypage' : 'pricing'}')" class="px-4 py-2 r-btn-navy text-xs">${freeNow ? '無料ログインして読む →' : '料金プランを見る →'}</button></div>`}
            ${linkedPart ? `
              <div class="p-4 bg-[#EEF5F2] border border-[#1C8A68] rounded-[5px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span class="f-mono text-[10px] text-[#1C8A68] font-bold block">RELATED REUSABLE ASSET</span>
                  <div class="font-bold text-sm text-[#101D2B] mt-0.5">${esc(linkedPart.title)}</div>
                  <div class="text-[#33403C] mt-0.5">譲渡価格：<strong class="f-mono">¥${Number(linkedPart.price).toLocaleString()}</strong></div>
                </div>
                <button type="button" onclick="openDrawer('part','${linkedPart.id}')" class="px-4 py-2.5 r-btn-primary text-xs shrink-0">切り出し資産の詳細を見る →</button>
              </div>` : ''}
            ${renderQABlock('report', r.id, r.authorId, Boolean(r.isSeed))}
          </article>
        </div>`;
    }
  }

  // 7. MARKET (ASSETS)
  else if (st.sec === 'market') {
    const cats = ['すべて','ソースコード','レシピ・仕入先','調査DB・検証録','LP・デザイン'];
    let list = (st.mCat === 'すべて' ? vAssets : vAssets.filter(p => p.cat === st.mCat))
      .filter(p => !st.searchQ || `${p.title} ${p.summary} ${p.cat} ${(p.items||[]).join(' ')}`.toLowerCase().includes(st.searchQ.toLowerCase()));
    if (st.sortBy === 'likes') list = [...list].sort((a,b) => likeCnt('asset',b.id,15) - likeCnt('asset',a.id,15));
    else if (st.sortBy === 'price_asc') list = [...list].sort((a,b) => Number(a.price) - Number(b.price));
    else if (st.sortBy === 'price_desc') list = [...list].sort((a,b) => Number(b.price) - Number(a.price));
    const { live, samples } = splitLiveAndSample(list);

    const renderPartCard = (p, i) => {
      const { specs } = extractAssetSpecs(p.items);
      return `
      <div onclick="openDrawer('part','${p.id}')" class="r-card p-5 hover:border-[#101D2B] cursor-pointer flex flex-col justify-between gap-4 transition-colors">
        <div class="space-y-2.5">
          <div class="flex flex-wrap justify-between gap-1 text-xs">
            <span class="f-mono font-semibold text-[#101D2B] flex flex-wrap items-center gap-1.5">${sampleBadge(p)} ${esc(p.code)} · ${esc(p.cat)} ${ratingBadge(p.authorId)}</span>
            <span class="f-mono px-2 py-0.5 bg-[#F2F4F2] rounded-[2px] text-[11px]">${p.price<=100000?'個人・法人購入可':'法人審査済限定'}</span>
          </div>
          <h2 class="f-serif text-base sm:text-lg font-bold text-[#101D2B] leading-snug">${esc(p.title)}</h2>
          <p class="text-xs sm:text-sm text-[#55626E]">${esc(p.summary)}</p>
          ${specs.length ? `
            <div class="flex flex-wrap gap-1.5 pt-1">
              ${specs.slice(0, 3).map(sp => `<span class="px-2 py-0.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[3px] text-[11px] text-[#222C35]"><strong class="text-[#101D2B]">${esc(sp.label)}:</strong> ${esc(sp.val)}</span>`).join('')}
            </div>` : ''}
        </div>
        <div class="pt-3 border-t border-[#DCE2DE] flex justify-between items-center">
          <div class="flex items-center gap-2">
            <span class="f-mono text-lg font-semibold text-[#101D2B]">¥${Number(p.price).toLocaleString()}</span>
            <button type="button" onclick="toggleLike(event,'asset','${p.id}')" class="f-mono text-xs px-2 py-0.5 border rounded-[4px] ${isLiked('asset',p.id)?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-[#F6F7F5] border-[#DCE2DE]'}">${isLiked('asset',p.id)?'♥':'♡'} ${likeCnt('asset',p.id,p.isSeed?16-i*2:0)}</button>
          </div>
          <span class="text-xs font-medium text-[#1C8A68]">取引条件・納品物を見る →</span>
        </div>
      </div>`;
    };

    app.innerHTML = `
      <div class="mb-6 border-b border-[#DCE2DE] pb-4">
        <div class="flex flex-wrap justify-between items-end gap-2">
          <div>
            <span class="f-mono text-[11px] text-[#1C8A68] font-semibold">REUSABLE BUSINESS ASSETS</span>
            <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B] mt-0.5">解体パーツ取引所（再利用できる事業資産）</h1>
            <p class="text-xs sm:text-sm text-[#55626E] mt-1">開発・制作・調査の立ち上げ時間と費用を圧縮。権利形態・引き継ぎ範囲を明示し、納品後の検収期間（3〜60日で自由設定）つきで安心して取引できます。</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="openHowToModal()" class="px-3 py-2 r-btn-outline text-xs">取引の進め方</button>
            <button onclick="openCorpRequest('【買い手リクエスト】欲しい事業資産（コード・レシピ・検証資料）の探索・紹介相談')" class="px-3 py-2 r-btn-outline text-xs text-[#1C8A68] border-[#1C8A68]">欲しい資産をリクエスト</button>
            <button onclick="go('submit',{submitType:'part'})" class="px-4 py-2 r-btn-navy text-xs">＋ 資産を出品</button>
          </div>
        </div>
        <div class="flex gap-2 overflow-x-auto no-sb mt-4">${cats.map(c=>`<button onclick="go('market',{mCat:'${c}',keepSearch:true})" class="px-3 py-1.5 text-xs border rounded-[4px] shrink-0 ${st.mCat===c?'bg-[#101D2B] text-white border-[#101D2B]':'bg-white border-[#DCE2DE] text-[#55626E]'}">${c}</button>`).join('')}</div>
        ${renderSearchSortBar(true)}
      </div>
      ${live.length ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${live.map((p,i)=>renderPartCard(p,i)).join('')}</div>` : renderEmptyLiveState('解体パーツ（再利用できる事業資産）', 'part', samples.length > 0)}
      ${samples.length ? `${renderSampleNoticeBanner()}<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${samples.map((p,i)=>renderPartCard(p,i)).join('')}</div>` : ''}`;
  }

  // 8. IDEAS
  else if (st.sec === 'ideas') {
    const filters = ['すべて','高校生（18歳未満）','高専生','大学生'];
    let list = (st.iFilter === 'すべて' ? vIdeas : vIdeas.filter(i => String(i.seg||'').includes(st.iFilter.replace('（18歳未満）',''))))
      .filter(x => !st.searchQ || `${x.title} ${x.problem} ${x.creator}`.toLowerCase().includes(st.searchQ.toLowerCase()));
    if (st.sortBy === 'likes') list = [...list].sort((a,b) => likeCnt('idea',b.id,25) - likeCnt('idea',a.id,25));
    const { live, samples } = splitLiveAndSample(list);

    const renderIdeaCard = (x, i) => `
      <article onclick="openDrawer('idea','${x.id}')" class="r-card p-5 hover:border-[#1C8A68] cursor-pointer flex flex-col justify-between gap-4 transition-colors">
        <div class="space-y-2">
          <div class="flex flex-wrap justify-between gap-1 text-xs">
            <span class="f-mono text-[#1C8A68] font-semibold flex flex-wrap items-center gap-1.5">${sampleBadge(x)} ${esc(x.code)} · ${esc(x.creator)} ${ratingBadge(x.authorId)}</span>
            ${x.isMinor ? '<span class="px-2 py-0.5 bg-[#E5EAE7] text-[#101D2B] text-[11px] font-medium rounded-[2px]">18歳未満・親権者同意2段階</span>' : ''}
          </div>
          <h2 class="f-serif text-base sm:text-lg font-bold text-[#101D2B] leading-snug">${esc(x.title)}</h2>
          <p class="text-xs sm:text-sm text-[#55626E] line-clamp-3">${esc(x.problem)}</p>
        </div>
        <div class="pt-3 border-t border-[#DCE2DE] flex justify-between items-center text-xs">
          <div class="flex items-center gap-2">
            <button type="button" onclick="toggleLike(event,'idea','${x.id}')" class="f-mono px-2 py-0.5 border rounded-[4px] ${isLiked('idea',x.id)?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-[#F6F7F5] border-[#DCE2DE]'}">${isLiked('idea',x.id)?'♥':'♡'} ${likeCnt('idea',x.id,x.isSeed?28-i*5:0)}</button>
            <span class="f-mono text-[#55626E]">NDA開示 ${x.corps||0}社</span>
          </div>
          <span class="text-[#1C8A68] font-medium">詳細・質問・NDA開示 →</span>
        </div>
      </article>`;

    app.innerHTML = `
      <div class="mb-6 border-b border-[#DCE2DE] pb-4">
        <div class="flex flex-wrap justify-between items-end gap-2">
          <div>
            <span class="f-mono text-[11px] text-[#1C8A68] font-semibold">CO-CREATION PROJECTS</span>
            <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B] mt-0.5">次世代アイデア共創市場（学生・個人×企業）</h1>
            <p class="text-xs sm:text-sm text-[#55626E] mt-1">出品無料・実名非公開。実名審査済法人のみ電磁的NDA同意（足跡記録）のうえ核心設計の閲覧・オファーが可能です。</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button onclick="openHowToModal()" class="px-3 py-2 r-btn-outline text-xs">取引の進め方</button>
            <button onclick="openCorpRequest('【共創スポンサー】自社課題テーマでの企画・アイデア公募（スポット公募相談）')" class="px-3 py-2 r-btn-outline text-xs">企業テーマ公募を相談</button>
            <button onclick="go('submit',{submitType:'idea'})" class="px-4 py-2 r-btn-primary text-xs">＋ アイデアを出品</button>
          </div>
        </div>
        <div class="flex gap-2 overflow-x-auto no-sb mt-4">${filters.map(f=>`<button onclick="go('ideas',{iFilter:'${f}',keepSearch:true})" class="px-3 py-1.5 text-xs border rounded-[4px] shrink-0 ${st.iFilter===f?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-white border-[#DCE2DE] text-[#55626E]'}">${f}</button>`).join('')}</div>
        ${renderSearchSortBar(false)}
      </div>
      ${live.length ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${live.map((x,i)=>renderIdeaCard(x,i)).join('')}</div>` : renderEmptyLiveState('次世代アイデア（学生・個人との共創企画）', 'idea', samples.length > 0)}
      ${samples.length ? `${renderSampleNoticeBanner()}<div class="grid grid-cols-1 md:grid-cols-2 gap-4">${samples.map((x,i)=>renderIdeaCard(x,i)).join('')}</div>` : ''}`;
  }
// 9. DEDICATED DEAL ROOM (WITH 5-STEP STATUS BAR, ACTION BADGES & REVIEWS)
  else if (st.sec === 'deals') {
    if (!st.user) {
      app.innerHTML = `<div class="max-w-lg mx-auto r-card p-8 text-center space-y-3"><h1 class="f-serif text-lg font-bold text-[#101D2B]">取引専用ルーム</h1><p class="text-sm text-[#55626E]">取引チャット・条件提案・決済・検収連絡を行うにはログインが必要です。</p><button onclick="go('mypage')" class="px-5 py-2.5 r-btn-navy text-xs">ログインする</button></div>`;
      return;
    }
    const active = st.offers.find(o => o.id === st.activeDealId) || st.offers[0] || null;
    if (active && active.id !== st.activeDealId) {
      st.activeDealId = active.id;
      Promise.all([loadDealMsgs(active.id), typeof loadProposalsForActiveDeal === 'function' ? loadProposalsForActiveDeal() : Promise.resolve()]).then(() => { renderMain(); scrollDealChatToBottom(); });
    }
    const msgs = active ? (st.dealMessagesMap[active.id] || []) : [];
    const isLocked = active && active.requires_parental_consent && active.status === 'awaiting_parental_consent' && !isAdmin();
    const partnerId = active ? (active.buyer_id === st.user.id ? active.seller_id : active.buyer_id) : null;
    const myRev = active ? st.reviewsByOffer[active.id] : null;
    const showListMob = st.mobileDealView === 'list';

    app.innerHTML = `
      <div class="mb-5 flex flex-wrap justify-between items-end gap-2">
        <div><h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B]">取引専用ルーム</h1><p class="text-xs sm:text-sm text-[#55626E] mt-1">買主・出品者・マイスト株式会社 RELAY運営事務局の3者専用ルームです。</p></div>
        <div class="flex items-center gap-2">
          <button type="button" onclick="openHowToModal()" class="px-3 py-1.5 r-btn-outline text-xs text-[#1C8A68] border-[#CFE0D8]">取引の進め方・検収ルール</button>
          ${isAdmin() ? `<span class="px-2.5 py-1 bg-[#1C8A68] text-white f-mono text-[11px] rounded-[2px]">ADMIN 全取引監視</span>` : ''}
        </div>
      </div>
      ${!st.offers.length ? `
        <div class="r-card p-10 text-center space-y-3 text-sm text-[#55626E]">
          <p>進行中の取引・オファーはまだありません。</p>
          <div class="flex flex-wrap justify-center gap-2"><button onclick="go('market')" class="px-4 py-2.5 r-btn-navy text-xs">事業資産を見る</button><button onclick="go('ideas')" class="px-4 py-2.5 r-btn-primary text-xs">共創アイデアを見る</button><button onclick="go('howto')" class="px-4 py-2.5 r-btn-outline text-xs">取引の進め方を見る</button></div>
        </div>
      ` : `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="${showListMob ? 'block' : 'hidden lg:block'} lg:col-span-4 r-card divide-y divide-[#DCE2DE]">
            <div class="p-3.5 bg-[#F2F4F2] text-xs font-bold text-[#101D2B]">取引一覧（${st.offers.length}件）</div>
            ${st.offers.map(o => {
              const sel = active && o.id === active.id;
              const roleTag = isAdmin() && o.buyer_id !== st.user.id && o.seller_id !== st.user.id ? '運営監視' : (o.buyer_id === st.user.id ? '申込済' : 'オファー受信');
              const oProps = (st.proposalsByOffer[o.id] || []).filter(p => p.status !== 'cancelled');
              const oProg = getDealProgressInfo(o, oProps);
              const needsAct =
                (oProps[0]?.status === 'proposed' && o.buyer_id === st.user.id) ||
                (oProps[0]?.status === 'paid' && o.seller_id === st.user.id) ||
                (oProps[0]?.status === 'delivered' && o.buyer_id === st.user.id);
              return `
                <button onclick="selectDeal('${o.id}')" class="w-full p-4 text-left transition-colors ${sel ? 'bg-[#F2F4F2] border-l-4 border-l-[#1C8A68]' : 'hover:bg-[#F6F7F5]'}">
                  <div class="flex flex-wrap justify-between items-center gap-1 text-[11px] mb-1">
                    <div class="flex items-center gap-1">
                      <span class="px-1.5 py-0.5 bg-[#101D2B] text-white font-medium rounded-[2px]">${roleTag}</span>
                      ${needsAct ? `<span class="px-1.5 py-0.5 r-badge-alert text-[9px]">要対応</span>` : ''}
                    </div>
                    <span class="f-mono text-[#1C8A68] font-semibold text-[10px]">${esc(oProg.label)}</span>
                  </div>
                  <div class="text-sm font-bold text-[#101D2B] line-clamp-1">${esc(findOfferTitle(o))}</div>
                  <div class="text-xs text-[#55626E] mt-0.5 truncate">${esc(o.offer_scheme)}</div>
                </button>`;
            }).join('')}
          </div>

          <div class="${!showListMob ? 'flex' : 'hidden lg:flex'} lg:col-span-8 r-card flex-col overflow-hidden">
            ${active ? `
              <div class="p-4 sm:p-5 border-b border-[#DCE2DE] space-y-3">
                <div class="flex justify-between items-center gap-2">
                  <button onclick="st.mobileDealView='list';renderMain()" class="lg:hidden text-xs text-[#1C8A68] font-semibold">← 取引一覧へ戻る</button>
                  <button onclick="copyShareUrl('deals/${active.id}')" class="ml-auto px-2.5 py-1 r-btn-outline text-[11px]">取引直リンクをコピー</button>
                </div>
                <div class="flex flex-wrap justify-between items-start gap-2">
                  <div><span class="f-mono text-[11px] text-[#1C8A68] font-semibold">${esc(active.offer_scheme)}</span><h2 class="f-serif text-base sm:text-lg font-bold text-[#101D2B] mt-0.5">${esc(findOfferTitle(active))}</h2></div>
                  <span class="f-mono text-xs px-2.5 py-1 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px] font-semibold">${active.proposed_amount_yen ? '¥' + Number(active.proposed_amount_yen).toLocaleString() : '条件協議'}</span>
                </div>
                ${isAdmin() ? `
                  <div class="p-3 bg-[#F2F4F2] border border-[#1C8A68] rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span class="font-bold text-[#1C8A68]">運営事務局操作:</span>
                    <div class="flex flex-wrap gap-1.5">
                      <button onclick="setOfferStatus('${active.id}','pending_admin')" class="px-2.5 py-1.5 r-btn-outline">チャット開放</button>
                      <button onclick="setOfferStatus('${active.id}','completed')" class="px-2.5 py-1.5 r-btn-primary">取引完了（評価解禁）</button>
                      <button onclick="setOfferStatus('${active.id}','cancelled')" class="px-2.5 py-1.5 border border-[#A63A3A] text-[#A63A3A] bg-white rounded-[4px]">キャンセル</button>
                    </div>
                  </div>` : ''}
              </div>

              <!-- 5段階取引ステータスバー（常設） -->
              ${renderDealStatusBar(active)}

              <!-- Stripe Connect 提案・エスクロー・チェックリストエリア（relay-connect.jsがここへ描画） -->
              <div id="deal-connect-slot"></div>

              <div id="deal-chat-scroll" class="p-4 sm:p-5 bg-[#F6F7F5] space-y-3 min-h-[260px] max-h-[50vh] overflow-y-auto">
                ${msgs.length ? msgs.map(m => {
                  const mine = m.sender_id === st.user.id, adm = m.sender_role === 'admin';
                  return `<div class="flex ${mine && !adm ? 'justify-end' : 'justify-start'}"><div class="max-w-[90%] sm:max-w-[85%] p-3.5 border text-sm space-y-1 rounded-[4px] ${adm ? 'bg-[#F2F4F2] border-[#1C8A68]' : (mine ? 'bg-[#101D2B] text-white border-[#101D2B]' : 'bg-white border-[#DCE2DE]')}">
                    <div class="flex flex-wrap justify-between gap-3 text-[11px] ${mine && !adm ? 'text-white/75' : 'text-[#55626E]'}"><span class="font-semibold ${adm ? 'text-[#1C8A68]' : ''}">${esc(m.sender_name)}</span><span class="f-mono">${new Date(m.created_at).toLocaleString('ja-JP')}</span></div>
                    <p class="leading-relaxed whitespace-pre-line break-words">${esc(m.body)}</p>
                  </div></div>`;
                }).join('') : `<p class="text-xs text-[#55626E] text-center py-10">まだメッセージはありません。納品物の範囲確認・引き継ぎ日程調整を行い、条件が固まったら上部パネルから「提案カード」を送信してください。</p>`}
              </div>

              <div class="sticky bottom-0 p-3.5 sm:p-4 border-t border-[#DCE2DE] bg-white">
                ${isLocked ? `<div class="p-3 bg-[#F2F4F2] border border-[#A63A3A] rounded-[4px] text-xs text-[#A63A3A]"><strong>【18歳未満保護ロック中】</strong> マイスト株式会社 RELAY運営事務局にて親権者同意書を確認後、チャットが開放されます。</div>`
                : `<form onsubmit="sendDealMsg(event,'${active.id}')" class="flex gap-2"><input id="deal-msg-in" required maxlength="2000" placeholder="メッセージを入力..." class="flex-1 px-3 py-2.5 r-input"/><button type="submit" class="px-5 py-2.5 r-btn-navy text-xs shrink-0">送信</button></form>`}
              </div>

              ${active.status === 'completed' ? `
                <div class="p-5 border-t border-[#DCE2DE] bg-[#EEF5F2]/80 text-xs sm:text-sm space-y-2.5">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <h3 class="font-bold text-[#101D2B]">取引完了・相手への評価レビュー（★1〜5）</h3>
                    <span class="f-mono text-[10px] text-[#1C8A68] font-semibold">TRUST &amp; REPUTATION</span>
                  </div>
                  ${myRev ? `<div class="p-3 bg-white border border-[#1C8A68] rounded-[4px] text-[#1C8A68] font-semibold">✓ 評価投稿済：${'★'.repeat(myRev.rating)}${'☆'.repeat(5-myRev.rating)} ${esc(myRev.comment)}</div>` : `
                    <form onsubmit="postReview(event,'${active.id}','${partnerId||''}')" class="space-y-2.5">
                      <p class="text-xs text-[#33403C]">実績評価がつくと、次回の出品やオファーがさらに成立しやすくなります。</p>
                      <div class="flex flex-wrap gap-1.5">${[1,2,3,4,5].map(n=>`<button type="button" onclick="st.selectedRating=${n};renderMain()" class="px-3 py-1.5 border rounded-[4px] f-mono text-xs ${st.selectedRating===n?'bg-[#101D2B] text-white border-[#101D2B]':'bg-white border-[#DCE2DE]'}">★${n}</button>`).join('')}</div>
                      <input id="rev-comment" maxlength="300" placeholder="取引のスムーズさ・引き継ぎ対応の感想を一言（任意）" class="w-full px-3 py-2 r-input bg-white"/>
                      <button type="submit" class="px-4 py-2.5 r-btn-primary text-xs font-semibold">評価レビューを送信する</button>
                    </form>`}
                </div>` : ''}
            ` : ''}
          </div>
        </div>`}`;
  }

  // 10. SELLER DASHBOARD
  else if (st.sec === 'seller') {
    if (!st.user) {
      app.innerHTML = `<div class="max-w-lg mx-auto r-card p-8 text-center space-y-3"><h1 class="f-serif text-lg font-bold text-[#101D2B]">出品者ダッシュボード</h1><p class="text-sm text-[#55626E]">出品の編集・削除・受取口座設定・NDA閲覧足跡を確認するにはログインが必要です。</p><button onclick="go('mypage')" class="px-5 py-2.5 r-btn-navy text-xs">ログインする</button></div>`;
      return;
    }
    const myIdeas = st.ideas.filter(x => !x.isSeed && x.authorId === st.user.id);
    const myAssets = st.assets.filter(x => !x.isSeed && x.authorId === st.user.id);
    const myReps = st.reports.filter(x => !x.isSeed && x.authorId === st.user.id);
    const totalPV = [...myIdeas, ...myAssets, ...myReps].reduce((a, b) => a + Number(b.views || 0), 0);
    const incoming = st.offers.filter(o => o.seller_id === st.user.id);

    app.innerHTML = `
      <div class="mb-6 flex flex-wrap justify-between items-end gap-3">
        <div><h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B]">出品者ダッシュボード</h1><p class="text-xs sm:text-sm text-[#55626E] mt-1">Stripe Connect自動送金の設定、出品の編集・削除、閲覧数、法人からのNDA閲覧足跡を管理できます。</p></div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" onclick="openHowToModal()" class="px-3 py-2.5 r-btn-outline text-xs">取引の進め方</button>
          <a href="guide.html#sec-listings" class="px-3.5 py-2.5 r-btn-outline text-xs">出品のコツ</a>
          <button onclick="go('submit')" class="px-4 py-2.5 r-btn-primary text-xs">＋ 新しく出品する</button>
        </div>
      </div>

      <!-- Stripe Connect KYC Card Slot -->
      <div id="seller-connect-slot"></div>

      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-7">
        <div class="r-card p-4"><span class="text-xs text-[#55626E] block">出品中の合計</span><span class="f-mono text-xl font-semibold text-[#101D2B]">${myIdeas.length + myAssets.length + myReps.length} 件</span></div>
        <div class="r-card p-4"><span class="text-xs text-[#55626E] block">累計閲覧数</span><span class="f-mono text-xl font-semibold text-[#101D2B]">${totalPV.toLocaleString()} PV</span></div>
        <div class="r-card p-4"><span class="text-xs text-[#55626E] block">受信オファー</span><span class="f-mono text-xl font-semibold text-[#1C8A68]">${incoming.length} 件</span></div>
        <div class="r-card p-4"><span class="text-xs text-[#55626E] block">NDA閲覧足跡</span><span class="f-mono text-xl font-semibold text-[#101D2B]">${st.footprints.length} 社</span></div>
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-8 space-y-3">
          <h2 class="f-serif text-base font-bold text-[#101D2B]">あなたの出品一覧（編集・削除）</h2>
          ${[
            ...myIdeas.map(x => ({ kind:'idea', tag:'アイデア', id:x.id, title:x.title, sub:x.terms, views:x.views })),
            ...myAssets.map(x => ({ kind:'asset', tag:'事業資産', id:x.id, title:x.title, sub:'¥'+Number(x.price).toLocaleString(), views:x.views })),
            ...myReps.map(x => ({ kind:'report', tag:'検死記事', id:x.id, title:x.title, sub:x.loss, views:x.views }))
          ].map(item => `
            <div class="r-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="min-w-0 space-y-1">
                <div class="flex items-center gap-2 text-xs"><span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px] font-medium">${item.tag}</span><span class="f-mono text-[#55626E]">${esc(item.sub)} · ${item.views} PV</span></div>
                <div class="font-bold text-sm text-[#101D2B] truncate">${esc(item.title)}</div>
              </div>
              <div class="flex items-center gap-2 shrink-0 text-xs">
                <button onclick="openEditModal('${item.kind}','${item.id}')" class="px-3.5 py-2 r-btn-outline">編集</button>
                <button onclick="deleteListing('${item.kind}','${item.id}')" class="px-3.5 py-2 border border-[#A63A3A] text-[#A63A3A] rounded-[4px]">削除</button>
              </div>
            </div>`).join('') || `<div class="r-card p-8 text-center text-sm text-[#55626E] space-y-3"><p>まだ出品した案件はありません。</p><div class="flex flex-wrap justify-center gap-2"><a href="guide.html#sec-listings" class="px-4 py-2.5 r-btn-outline text-xs">出品ガイド・投稿例を見る</a><button onclick="go('submit')" class="px-4 py-2.5 r-btn-navy text-xs">最初の出品を作成する →</button></div></div>`}
        </div>
        <div class="lg:col-span-4 r-card p-5 space-y-3">
          <h2 class="text-sm font-bold text-[#101D2B] border-b border-[#DCE2DE] pb-2">電磁的NDA 閲覧足跡ログ</h2>
          ${st.footprints.length ? `<div class="divide-y divide-[#DCE2DE] text-xs">${st.footprints.map(f=>`<div class="py-2.5"><div class="font-semibold text-[#101D2B]">${esc(f.viewer_company_name)}</div><div class="f-mono text-[10px] text-[#55626E]">${new Date(f.agreed_at).toLocaleString('ja-JP')}</div></div>`).join('')}</div>`
          : `<p class="text-xs text-[#55626E] py-4">実名審査済法人があなたのアイデアを開示すると、ここに法人名と日時が即時記録されます。</p>`}
        </div>
      </div>`;
  }

  // 11. SUBMIT PAGE (WITH DRAFT AUTO-SAVE)
  else if (st.sec === 'submit') {
    const previewFee = calcPartFee(st.submitPricePreview);
    const previewNet = Math.max(0, st.submitPricePreview - previewFee);
    const guideAnchor = st.submitType === 'part' ? 'guide-part' : (st.submitType === 'report' ? 'guide-report' : 'guide-idea');
    const existingDraft = getSubmitDraft(st.submitType);
    app.innerHTML = `
      <div class="max-w-2xl mx-auto space-y-4">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B]">無料出品デスク</h1>
            <p class="text-xs sm:text-sm text-[#55626E] mt-1">出品は無料です。入力内容はブラウザに自動下書き保存されるため、途中離脱しても消えません。</p>
          </div>
          <a href="guide.html#${guideAnchor}" class="px-3.5 py-2 rounded-[4px] bg-[#EEF5F2] border border-[#1C8A68] text-[#0E241E] text-xs font-semibold hover:bg-[#E0EFE8] transition-colors">詳しい書き方・OK/NG例を見る →</a>
        </div>

        <div class="r-card p-5 sm:p-7 space-y-5">
          <div class="space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#55626E]">出品する種別を選択</span>
              <div class="flex items-center gap-2 text-[11px]">
                <span id="submit-draft-status" class="f-mono text-[#1C8A68] font-medium">${existingDraft ? `下書き保存済（${esc(existingDraft.savedAt || '')}）` : '入力時に自動下書き保存'}</span>
                ${existingDraft ? `<button type="button" onclick="clearSubmitDraft('${st.submitType}')" class="text-[#A63A3A] underline">下書きをクリア</button>` : ''}
              </div>
            </div>
            <div class="grid grid-cols-3 gap-2 text-xs">
              <button type="button" onclick="go('submit',{submitType:'part'})" class="py-2.5 px-2 border rounded-[4px] font-medium ${st.submitType==='part'?'bg-[#101D2B] text-white border-[#101D2B]':'bg-[#F6F7F5] border-[#DCE2DE]'}">解体パーツ<span class="hidden sm:inline">（事業資産）</span></button>
              <button type="button" onclick="go('submit',{submitType:'idea'})" class="py-2.5 px-2 border rounded-[4px] font-medium ${st.submitType==='idea'?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-[#F6F7F5] border-[#DCE2DE]'}">次世代アイデア<span class="hidden sm:inline">（共創）</span></button>
              <button type="button" onclick="go('submit',{submitType:'report'})" class="py-2.5 px-2 border rounded-[4px] font-medium ${st.submitType==='report'?'bg-[#101D2B] text-white border-[#101D2B]':'bg-[#F6F7F5] border-[#DCE2DE]'}">検死レポート<span class="hidden sm:inline">（撤退録）</span></button>
            </div>
          </div>

          ${renderSubmitAIHelper()}

          <div class="r-card-sub px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div class="text-[#33403C]"><strong>手動で書く場合：</strong>記入用の見出し枠だけをワンクリックで挿入できます。</div>
            <button type="button" onclick="insertSubmitSkeleton()" class="px-3 py-1.5 r-btn-outline text-xs shrink-0 self-start sm:self-auto">＋ 見出し枠を挿入</button>
          </div>

          <form onsubmit="submitListing(event)" oninput="saveSubmitDraft('${st.submitType}')" onchange="saveSubmitDraft('${st.submitType}')" class="space-y-4 text-sm">
            ${st.submitType === 'idea' ? `
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">企画タイトル</label><input id="s-i-title" required placeholder="例：地方高校の部活遠征バス空席を近隣校同士で相乗り最適化する配車マッチング" class="w-full px-3 py-2.5 r-input"/></div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-[#101D2B] mb-1">公開属性（本名・学校名は非公開）</label>
                  <select id="s-i-attr" onchange="syncMinorByAttr()" class="w-full px-3 py-2.5 r-input">
                    <option value="高校生（18歳未満）">高校生（18歳未満）</option>
                    <option value="高専生">高専生</option>
                    <option value="大学生">大学生</option>
                    <option value="個人クリエイター">個人クリエイター</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#101D2B] mb-1">希望する取引形態</label>
                  <select id="s-i-scheme" class="w-full px-3 py-2.5 r-input">
                    <option value="both">買取・共同開発どちらも可</option>
                    <option value="codev">共同開発・スポンサー</option>
                    <option value="buyout">企画買取</option>
                  </select>
                </div>
              </div>
              <div class="p-3 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px] space-y-1 text-xs">
                <label class="flex items-center gap-2 font-semibold text-[#101D2B] cursor-pointer">
                  <input id="s-i-minor" type="checkbox" checked disabled/>
                  <span>18歳未満の出品です（オファー到着時に親権者同意2段階ゲートを適用）</span>
                </label>
                <p id="s-i-minor-note" class="text-[11px] text-[#55626E] pl-5">※「高校生（18歳未満）」選択時は親権者同意2段階ゲートが自動適用されます。</p>
              </div>
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">希望条件・予算目安</label><input id="s-i-budget" placeholder="例：企画買取 ¥200,000 または 共同開発＋ロイヤリティ5%" class="w-full px-3 py-2.5 r-input"/></div>
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">無料公開パート（誰のどんな課題か・着眼点 ※連絡先・具体的な学校名・模倣される核心は書かない）</label><textarea id="s-i-pitch" rows="4" required class="w-full px-3 py-2.5 r-input"></textarea></div>
              <div><label class="block text-xs font-semibold text-[#1C8A68] mb-1">電磁的NDA限定パート（具体的な仕組み・試作や調査の進捗・企業に求める役割）</label><textarea id="s-i-core" rows="4" required class="w-full px-3 py-2.5 r-input"></textarea></div>
            ` : st.submitType === 'part' ? `
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">事業資産（パーツ）名</label><input id="s-p-title" required placeholder="例：予約＆電子カルテSaaS 本番ソースコード一式（React / Supabase）" class="w-full px-3 py-2.5 r-input"/></div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">カテゴリ</label><select id="s-p-cat" class="w-full px-3 py-2.5 r-input"><option>ソースコード</option><option>レシピ・仕入先</option><option>調査DB・検証録</option><option>LP・デザイン</option></select></div>
                <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">譲渡・許諾価格（税込・最低¥30,000）</label><input id="s-p-price" type="number" min="30000" step="1000" value="${st.submitPricePreview}" oninput="st.submitPricePreview=Number(this.value)||0;document.getElementById('live-part-fee').textContent='¥'+calcPartFee(st.submitPricePreview).toLocaleString();document.getElementById('live-part-net').textContent='¥'+Math.max(0,st.submitPricePreview-calcPartFee(st.submitPricePreview)).toLocaleString();" required class="w-full px-3 py-2.5 r-input f-mono"/></div>
              </div>
              <div class="p-3.5 r-card-sub text-xs space-y-1">
                <div class="flex justify-between"><span>成約時の仲介手数料（15%・最低¥5,000・税込）</span><span id="live-part-fee" class="f-mono">¥${previewFee.toLocaleString()}</span></div>
                <div class="flex justify-between font-bold text-[#1C8A68]"><span>出品者のお受取見込額（自動送金）</span><span id="live-part-net" class="f-mono text-sm">¥${previewNet.toLocaleString()}</span></div>
                <p class="text-[11px] text-[#55626E] pt-0.5">※Stripe Checkout（カード／銀行振込）で一時預かり後、合意した検収期間（3〜60日）の完了でStripe Connectから自動送金されます。</p>
              </div>

              <div class="p-4 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px] space-y-3">
                <div class="text-xs font-bold text-[#101D2B]">定型取引条件（買い手企業が比較・稟議しやすくなります）</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label class="block font-semibold text-[#101D2B] mb-1">権利形態（譲渡 / 利用許諾）</label>
                    <select id="s-p-license" class="w-full px-2.5 py-2 r-input bg-white">
                      <option value="著作権譲渡（独占）">著作権譲渡（独占・1社限定）</option>
                      <option value="非独占利用許諾（商用可）">非独占利用許諾（商用活用可・複数社販売可）</option>
                      <option value="独占的利用許諾">独占的利用許諾（条件は取引ルームで合意）</option>
                      <option value="レシピ・ノウハウ提供（商用可）">レシピ・調査ノウハウ提供（商用活用可）</option>
                    </select>
                  </div>
                  <div>
                    <label class="block font-semibold text-[#101D2B] mb-1">引き継ぎ・サポート範囲</label>
                    <select id="s-p-support" class="w-full px-2.5 py-2 r-input bg-white">
                      <option value="オンライン面談60分×1回＋資料納品">オンライン面談60分×1回＋資料納品</option>
                      <option value="ファイル・手順書納品＋7日間チャット質問対応">ファイル・手順書納品＋7日間チャット対応</option>
                      <option value="データ・ファイル納品のみ（定型取引）">データ・ファイル納品のみ（定型セルフ導入）</option>
                      <option value="初期導入・追加改修も別途見積で相談可">初期導入・追加改修も別途見積で相談可</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#101D2B] mb-1">買い手が削減できる開発・調査の目安（任意・1行）</label>
                  <input id="s-p-saving" placeholder="例：ゼロから開発する場合に比べ、初期開発期間約2〜3ヶ月分を短縮想定" class="w-full px-3 py-2 r-input bg-white text-xs"/>
                </div>
              </div>

              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">資産の概要（稼働・検証の事実、そのまま使える範囲、買い手側で差し替えが必要な前提）</label><textarea id="s-p-sum" rows="3" required class="w-full px-3 py-2.5 r-input"></textarea></div>
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">具体的な納品物リスト（1行に1項目ずつ入力）</label><textarea id="s-p-items" rows="4" placeholder="例：\nTypeScript / React / Supabase 全ソースコード一式\nDBスキーマ定義書・環境構築手順書PDF" class="w-full px-3 py-2.5 r-input"></textarea></div>
              <label class="flex items-start gap-2 p-3 bg-[#EEF5F2] border border-[#CFE0D8] rounded-[4px] text-xs cursor-pointer">
                <input id="s-p-clean" type="checkbox" required checked class="mt-0.5"/>
                <span><strong>個人情報・権利クリア確認：</strong>納品物に旧顧客の個人情報や第三者の秘密情報が含まれておらず、譲渡または利用許諾する正当な権限を有していることを確認しました。</span>
              </label>
            ` : `
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">レポートタイトル</label><input id="s-r-title" required placeholder="例：自家焙煎カフェ14ヶ月撤退の検死——リピート率52%でも資金枯渇した坪家賃と稼働率" class="w-full px-3 py-2.5 r-input"/></div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">業種</label><select id="s-r-ind" class="w-full px-3 py-2.5 r-input"><option>飲食・実店舗</option><option>D2C・サブスク</option><option>SaaS・開発</option><option>その他</option></select></div>
                <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">運営期間</label><input id="s-r-dur" value="12ヶ月撤退" class="w-full px-3 py-2.5 r-input"/></div>
                <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">累積純損失</label><input id="s-r-loss" value="-¥3,000,000" class="w-full px-3 py-2.5 r-input f-mono"/></div>
              </div>
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">無料公開パート（事業概要・うまくいっていた数字や資産・撤退の経緯）</label><textarea id="s-r-free" rows="4" required class="w-full px-3 py-2.5 r-input"></textarea></div>
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">致命傷の敗因分析（会員限定パート：損益分岐に届かなかった単価・固定費・CPA等の構造）</label><textarea id="s-r-cause" rows="3" required class="w-full px-3 py-2.5 r-input"></textarea></div>
              <div><label class="block text-xs font-semibold text-[#101D2B] mb-1">次の事業者が検証の無駄を減らせる教訓（1〜2文）</label><input id="s-r-lesson" required class="w-full px-3 py-2.5 r-input"/></div>
            `}
            ${renderUploadNoticeBox(st.submitType)}
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div class="p-3 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px] space-y-1.5">
                <label class="block font-semibold text-[#101D2B]">公開画像（最大3枚・JPG/PNG/WebP）</label>
                <input id="s-pub-imgs" type="file" accept="image/jpeg,image/png,image/webp" multiple class="w-full text-xs"/>
              </div>
              <div class="p-3 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px] space-y-1.5">
                <label class="block font-semibold text-[#101D2B]">公開PDF（任意・5MB以下）</label>
                <input id="s-pub-pdf" type="file" accept="application/pdf" class="w-full text-xs"/>
              </div>
            </div>
            ${st.submitType !== 'part' ? `
              <div class="p-3 bg-[#FDF7EC] border border-[#E5C896] rounded-[4px] space-y-1.5 text-xs">
                <label class="block font-semibold text-[#8A5A14]">${st.submitType==='idea'?'NDA限定 PDF（核心設計・試算資料など・10MB以下）':'会員限定 PDF（月次PL詳細など・10MB以下）'}</label>
                <input id="s-priv-pdf" type="file" accept="application/pdf" class="w-full text-xs"/>
              </div>
            ` : ''}
            <button type="submit" ${st.busy?'disabled':''} class="w-full py-3 r-btn-primary text-sm font-semibold disabled:opacity-50">${st.busy?'保存中...':'無料で公開登録する →'}</button>
          </form>
        </div>
      </div>`;
    applyGuidePrefillIfAny();
  }

  // 12. PRICING
  else if (st.sec === 'pricing') {
    const pf = calcPartFee(st.simPrice), ifee = calcIdeaFee(st.simPrice);
    app.innerHTML = `
      <div class="space-y-7">
        <div class="flex flex-wrap justify-between items-end gap-2">
          <div>
            <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B]">料金プラン・取引手数料ルール（運営：マイスト株式会社）</h1>
            <p class="text-xs sm:text-sm text-[#55626E] mt-1">システム開始日（${esc(st.siteSettings.launch_date)}）から半年間（${esc(st.siteSettings.free_until_date)}まで）は年会費・月額会費が無料です。成約時の取引手数料および個別支援費は期間中も適用されます。</p>
          </div>
          <button type="button" onclick="go('howto')" class="px-3.5 py-2 r-btn-outline text-xs text-[#1C8A68] border-[#1C8A68]">取引の進め方・送金スケジュール →</button>
        </div>

        <div class="r-card border-l-4 border-l-[#1C8A68] p-5 sm:p-6 space-y-2 text-xs sm:text-sm">
          <div class="flex flex-wrap items-center gap-2">
            <span class="px-2 py-0.5 ${freeNow ? 'bg-[#1C8A68]' : 'bg-[#55626E]'} text-white f-mono text-[10px] font-semibold rounded-[2px]">
              ${freeNow ? `現在：月額会費無料期間（〜${esc(st.siteSettings.free_until_date)}）` : '現在：通常プラン期間'}
            </span>
            <strong class="text-[#101D2B]">料金ルールの要点</strong>
          </div>
          <ul class="space-y-1 text-[#33403C]">
            <li>・<strong>固定期間の会費無料：</strong>無料期間は登録日基準ではなく ${esc(st.siteSettings.free_until_date)} までの固定期間です（自動課金なし）。期間終了後のご利用開始は初月から通常料金となります。</li>
            <li>・<strong>取引成立時の手数料：</strong>事業資産パーツ売買（出品者側15%・最低¥5,000）、アイデア買取（買主企業側15%・最低¥15,000）、共同開発契約（買主企業側¥55,000〜）は無料期間中も適用されます。</li>
          </ul>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
          <div class="r-card p-5 flex flex-col justify-between"><div><div class="f-mono text-xs text-[#55626E]">FREE（出品者・一般）</div><div class="f-mono text-2xl font-bold text-[#101D2B] mt-1">¥0</div><ul class="mt-4 space-y-1.5 text-xs text-[#55626E]"><li>・全カテゴリの出品無料</li><li>・AI出品コーチ＆下書き保存</li><li>・公開質問・スキ・Stripe自動送金受取</li></ul></div><button onclick="go('mypage',{authMode:'signup',authRole:'individual'})" class="mt-5 py-2.5 r-btn-outline text-xs">無料登録</button></div>
          <div class="r-card p-5 flex flex-col justify-between"><div><div class="f-mono text-xs text-[#55626E]">STANDARD（個人研究・購入）</div><div class="mt-1">${freeNow ? `<span class="f-mono text-xs text-[#55626E] line-through block">期間終了後 ¥2,980/月</span><span class="f-mono text-2xl font-bold text-[#1C8A68]">現在 ¥0</span>` : `<span class="f-mono text-2xl font-bold text-[#101D2B]">¥2,980</span><span class="text-xs">/月</span>`}</div><ul class="mt-4 space-y-1.5 text-xs text-[#55626E]"><li>・検死レポート月次PL全文</li><li>・¥100,000以下の事業資産購入可</li></ul></div><button onclick="go('mypage')" class="mt-5 py-2.5 r-btn-navy text-xs">${freeNow ? '無料登録して利用' : 'Standard申込'}</button></div>
          <div class="r-card border-2 border-[#1C8A68] p-5 flex flex-col justify-between"><div><div class="flex justify-between items-center"><span class="f-mono text-xs text-[#1C8A68] font-semibold">PRO（法人実名審査）</span><span class="px-1.5 py-0.5 r-badge-gold f-mono text-[10px] font-semibold">残${st.siteSettings.pro_remaining_slots}枠</span></div><div class="mt-1">${freeNow ? `<span class="f-mono text-xs text-[#55626E] block">終了後 創設¥9,800/月（定価¥14,800）</span><span class="f-mono text-2xl font-bold text-[#1C8A68]">現在 ¥0</span>` : `<span class="f-mono text-xs text-[#55626E] line-through block">定価 ¥14,800/月</span><span class="f-mono text-2xl font-bold text-[#1C8A68]">¥9,800</span><span class="text-xs">/月</span>`}</div><ul class="mt-3 space-y-1.5 text-xs text-[#55626E]"><li>・全価格帯の事業資産パーツ購入可</li><li>・共創アイデア電磁的NDA開示＆オファー</li><li>・欲しい資産の探索リクエスト相談</li></ul></div><button onclick="go('partner')" class="mt-5 py-2.5 r-btn-primary text-xs">創設パートナー詳細 →</button></div>
          <div class="r-card-sub p-5 flex flex-col justify-between"><div><div class="f-mono text-xs text-[#55626E]">ENTERPRISE / 個別公募</div><div class="mt-1">${freeNow ? `<span class="f-mono text-xs text-[#55626E] block">終了後 月額¥49,800〜</span><span class="f-mono text-xl font-bold text-[#101D2B]">個別見積・公募対応</span>` : `<span class="f-mono text-2xl font-bold text-[#101D2B]">¥49,800〜</span><span class="text-xs">/月</span>`}</div><ul class="mt-4 space-y-1.5 text-xs text-[#55626E]"><li>・自社課題テーマでのスポット企画公募</li><li>・複数担当者アカウント・個別探索伴走</li></ul></div><button onclick="go('corporate')" class="mt-5 py-2.5 r-btn-outline text-xs">法人相談・お見積り</button></div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div class="lg:col-span-7 r-card p-6 space-y-4 text-xs sm:text-sm">
            <h2 class="f-serif text-base font-bold text-[#101D2B]">取引手数料・手取りシミュレーター（税込）</h2>
            <div class="flex justify-between"><span>想定取引金額</span><span class="f-mono font-bold text-base text-[#101D2B]">¥${st.simPrice.toLocaleString()}</span></div>
            <input type="range" min="30000" max="1000000" step="10000" value="${st.simPrice}" oninput="st.simPrice=+this.value;renderMain()" class="w-full"/>
            <div class="p-4 r-card-sub space-y-2 text-xs">
              <div class="flex justify-between"><span>解体パーツ（事業資産）売却時の出品者受取</span><span class="f-mono font-bold text-[#1C8A68]">¥${(st.simPrice-pf).toLocaleString()}（手数料 ¥${pf.toLocaleString()}）</span></div>
              <div class="flex justify-between"><span>アイデア買取時の出品者受取</span><span class="f-mono font-bold text-[#101D2B]">¥${st.simPrice.toLocaleString()}（全額受領 / 買主企業手数料 ¥${ifee.toLocaleString()}）</span></div>
              <div class="flex justify-between"><span>共同開発契約時の買主企業手数料</span><span class="f-mono">${st.simPrice>=1000000?'¥110,000':'¥55,000'}</span></div>
            </div>
          </div>
          <div class="lg:col-span-5 r-card-sub p-6 space-y-2.5 text-xs">
            <h3 class="font-bold text-sm text-[#101D2B]">Stripe Connect自動送金・検収の運用</h3>
            <p class="text-[#33403C] leading-relaxed">・<strong>カード＆専用口座銀行振込に対応：</strong>Stripe Checkout経由でクレジットカードおよび法人経理にも使いやすい銀行振込の両方に対応しています。</p>
            <p class="text-[#33403C] leading-relaxed">・<strong>自由設定の検収保護と自動送金：</strong>提案時に合意した検収期間（3〜60日）内の検収完了（または異議なし満了）でStripe Connectから出品者（18歳未満は保護者名義）口座へ自動振込されます。</p>
          </div>
        </div>
      </div>`;
  }

  // 13. MYPAGE
  else if (st.sec === 'mypage') {
    const likedKeys = Object.keys(st.myLikes);
    const myRevs = st.user ? (st.reviewsByUser[st.user.id] || []) : [];

    if (st.passwordRecoveryMode) {
      app.innerHTML = `
        <div class="max-w-lg mx-auto r-card p-6 space-y-4">
          <div class="flex items-center justify-between border-b border-[#DCE2DE] pb-3">
            <h1 class="f-serif text-lg font-bold text-[#101D2B]">新しいパスワードの設定</h1>
            <button type="button" onclick="st.passwordRecoveryMode=false;renderMain()" class="px-2.5 py-1 r-btn-outline text-xs">閉じる</button>
          </div>
          <form onsubmit="handlePasswordUpdate(event)" class="space-y-4 text-sm">
            <div>
              <label class="block text-xs font-semibold text-[#101D2B] mb-1">新しいパスワード（6文字以上）</label>
              <div class="relative">
                <input id="a-new-pass" type="password" minlength="6" required placeholder="新しいパスワードを入力" class="w-full pl-3 pr-14 py-2.5 r-input"/>
                <button type="button" onclick="togglePassVis('a-new-pass', this)" class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] text-[#55626E] hover:text-[#101D2B] bg-white border border-[#DCE2DE] rounded-[3px]">表示</button>
              </div>
            </div>
            <button type="submit" ${st.busy?'disabled':''} class="w-full py-3 r-btn-primary text-sm font-semibold disabled:opacity-50">${st.busy?'更新中...':'パスワードを更新する'}</button>
          </form>
        </div>`;
      return;
    }

    app.innerHTML = `
      <div class="max-w-3xl mx-auto space-y-6">
        <div class="flex justify-between items-center">
          <h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B]">マイページ</h1>
          ${st.user ? `<div class="flex gap-2"><button onclick="go('seller')" class="px-3 py-1.5 r-btn-outline text-xs">出品者管理へ</button><button onclick="signOut()" class="px-3 py-1.5 r-btn-outline text-xs">ログアウト</button></div>` : `<button type="button" onclick="go('howto')" class="text-xs font-semibold text-[#1C8A68] hover:underline">取引の進め方を見る →</button>`}
        </div>
        ${!st.user ? `
          <div class="r-card p-5 sm:p-6 space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE2DE] pb-3 text-xs">
              <div class="flex gap-2">
                <button type="button" onclick="st.authMode='login';renderMain()" class="px-4 py-2 rounded-[4px] font-medium ${st.authMode==='login'?'bg-[#101D2B] text-white':'bg-[#F2F4F2] text-[#55626E]'}">ログイン</button>
                <button type="button" onclick="st.authMode='signup';renderMain()" class="px-4 py-2 rounded-[4px] font-medium ${st.authMode==='signup'?'bg-[#101D2B] text-white':'bg-[#F2F4F2] text-[#55626E]'}">新規会員登録（無料）</button>
              </div>
              <span class="px-2 py-0.5 r-badge-gold f-mono text-[10px] font-semibold">法人創設枠 先着100社（残${st.siteSettings.pro_remaining_slots}社）</span>
            </div>

            ${st.authMode === 'reset' ? `
              <form onsubmit="handlePasswordResetRequest(event)" class="space-y-4 text-sm">
                <div class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px] text-xs text-[#55626E] leading-relaxed">
                  ご登録のメールアドレスを入力してください。パスワード再設定用のリンクを記載したメールをお送りします。
                </div>
                <div>
                  <label class="block text-xs font-semibold text-[#101D2B] mb-1">登録メールアドレス</label>
                  <input id="a-reset-email" type="email" required placeholder="mail@example.com" class="w-full px-3 py-2.5 r-input"/>
                </div>
                <div class="flex flex-col sm:flex-row gap-2">
                  <button type="button" onclick="st.authMode='login';renderMain()" class="px-4 py-3 r-btn-outline text-xs sm:w-36">← ログインへ戻る</button>
                  <button type="submit" ${st.busy?'disabled':''} class="flex-1 py-3 r-btn-navy text-sm font-semibold disabled:opacity-50">${st.busy?'送信中...':'再設定メールを送信する'}</button>
                </div>
              </form>
            ` : `
              <form onsubmit="handleAuth(event)" class="space-y-4 text-sm">
                ${st.authMode === 'signup' ? `
                  <div class="space-y-1.5">
                    <label class="block text-xs font-semibold text-[#101D2B]">登録タイプを選択</label>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button type="button" onclick="st.authRole='individual';renderMain()" class="p-3.5 border rounded-[5px] text-left transition-colors ${st.authRole!=='corporation'?'border-[#1C8A68] bg-[#EEF5F2]':'border-[#DCE2DE] bg-white hover:bg-[#F6F7F5]'}">
                        <div class="text-xs font-bold ${st.authRole!=='corporation'?'text-[#1C8A68]':'text-[#101D2B]'}">個人・学生</div>
                        <div class="text-[11px] text-[#55626E] mt-0.5">事業資産・アイデア出品、撤退記事の閲覧</div>
                      </button>
                      <button type="button" onclick="st.authRole='corporation';renderMain()" class="p-3.5 border rounded-[5px] text-left transition-colors ${st.authRole==='corporation'?'border-[#101D2B] bg-[#F2F4F2]':'border-[#DCE2DE] bg-white hover:bg-[#F6F7F5]'}">
                        <div class="flex items-center justify-between gap-1">
                          <span class="text-xs font-bold text-[#101D2B]">法人・企業</span>
                          <span class="px-1.5 py-0.5 r-badge-gold f-mono text-[9px] font-semibold">先着100社 残${st.siteSettings.pro_remaining_slots}</span>
                        </div>
                        <div class="text-[11px] text-[#55626E] mt-0.5">資産購入・NDA開示・共創オファー（創設枠対象）</div>
                      </button>
                    </div>
                  </div>

                  ${st.authRole === 'corporation' ? `
                    <div class="space-y-3 p-4 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px]">
                      <div class="p-3 bg-[#FDF7EC] border border-[#E5C896] rounded-[4px] space-y-1.5 text-xs">
                        <div class="flex flex-wrap items-center justify-between gap-1">
                          <span class="font-bold text-[#8A5A14]">先着100社限定・創設パートナー枠（残 ${st.siteSettings.pro_remaining_slots} 社）対象</span>
                          <button type="button" onclick="go('partner')" class="text-[11px] text-[#1C8A68] font-semibold hover:underline">特典詳細 →</button>
                        </div>
                        <p class="text-[11px] text-[#55626E] leading-relaxed">${esc(st.siteSettings.free_until_date)}までは月額会費¥0、有料移行後も通常月額¥14,800のPro法人プランをご契約継続中ずっと<strong>月額¥9,800（税込）</strong>でご利用いただけます（自動課金なし）。</p>
                        <label class="flex items-center gap-2 pt-1 font-semibold text-[#101D2B] cursor-pointer">
                          <input id="a-founding" type="checkbox" ${st.authFoundingWish?'checked':''} onchange="st.authFoundingWish=this.checked"/>
                          <span>創設パートナー枠（先着100社限定）での審査・登録を希望する</span>
                        </label>
                      </div>
                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label class="block text-xs font-semibold text-[#101D2B] mb-1">会社名 <span class="text-[#A63A3A]">*</span></label>
                          <input id="a-comp" required placeholder="例：株式会社〇〇" class="w-full px-3 py-2.5 r-input bg-white"/>
                        </div>
                        <div>
                          <label class="block text-xs font-semibold text-[#101D2B] mb-1">ご担当者名 <span class="text-[#A63A3A]">*</span></label>
                          <input id="a-name" required placeholder="例：山田 太郎" class="w-full px-3 py-2.5 r-input bg-white"/>
                        </div>
                      </div>
                      <p class="text-[11px] text-[#55626E]">※ご登録後、マイスト株式会社 RELAY運営事務局にて法人実名確認が完了するとアイデアの電磁的NDA開示・オファーが可能になります。</p>
                    </div>
                  ` : `
                    <div class="space-y-3 p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px]">
                      <div>
                        <label class="block text-xs font-semibold text-[#101D2B] mb-1">表示名（ニックネーム可） <span class="text-[#A63A3A]">*</span></label>
                        <input id="a-name" required placeholder="例：ソウタ / 個人開発者A" class="w-full px-3 py-2.5 r-input bg-white"/>
                      </div>
                      <label class="flex items-start gap-2 text-xs cursor-pointer pt-0.5">
                        <input id="a-minor" type="checkbox" class="mt-0.5"/>
                        <span><strong>18歳未満です</strong><span class="block text-[11px] text-[#55626E]">※出品時は実名・学校名非公開。オファー到着時の親権者同意確認および保護者名義KYC・口座で安全に受取できます。</span></span>
                      </label>
                    </div>
                  `}
                ` : ''}

                <div>
                  <label class="block text-xs font-semibold text-[#101D2B] mb-1">${st.authMode==='signup' && st.authRole==='corporation' ? '法人メールアドレス' : 'メールアドレス'}</label>
                  <input id="a-email" type="email" required placeholder="mail@example.com" class="w-full px-3 py-2.5 r-input"/>
                </div>
                <div>
                  <div class="flex items-center justify-between mb-1">
                    <label class="block text-xs font-semibold text-[#101D2B]">パスワード（6文字以上）</label>
                    ${st.authMode === 'login' ? `<button type="button" onclick="st.authMode='reset';renderMain()" class="text-[11px] text-[#1C8A68] hover:underline">パスワードをお忘れですか？</button>` : ''}
                  </div>
                  <div class="relative">
                    <input id="a-pass" type="password" minlength="6" required placeholder="6文字以上の半角英数字" class="w-full pl-3 pr-14 py-2.5 r-input"/>
                    <button type="button" onclick="togglePassVis('a-pass', this)" class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 text-[11px] text-[#55626E] hover:text-[#101D2B] bg-white border border-[#DCE2DE] rounded-[3px]">表示</button>
                  </div>
                </div>
                <button type="submit" ${st.busy?'disabled':''} class="w-full py-3 ${st.authMode==='signup'?'r-btn-primary':'r-btn-navy'} text-sm font-semibold disabled:opacity-50">
                  ${st.busy ? '処理中...' : (st.authMode==='signup' ? (st.authRole==='corporation' ? '法人アカウントを無料登録する →' : '個人・学生アカウントを無料登録する →') : 'ログインする')}
                </button>

                ${st.authMode === 'login' ? `
                  <div class="pt-3 border-t border-[#DCE2DE] text-xs text-[#55626E] flex flex-wrap items-center justify-between gap-2">
                    <span>企業の皆様へ：法人アカウント登録または欲しい事業資産の探索リクエストを受付中です。</span>
                    <div class="flex gap-3 shrink-0">
                      <button type="button" onclick="st.authMode='signup';st.authRole='corporation';renderMain()" class="font-semibold text-[#1C8A68] hover:underline">新規法人登録 →</button>
                      <button type="button" onclick="go('corporate')" class="font-medium text-[#101D2B] hover:underline">法人相談 →</button>
                    </div>
                  </div>
                ` : ''}
              </form>
            `}
          </div>
        ` : `
          <div class="r-card p-5 text-sm space-y-2.5">
            <div class="flex flex-wrap justify-between items-center gap-2">
              <span class="font-bold text-base text-[#101D2B]">${esc(st.profile?.display_name || st.user.email)} ${st.profile?.is_founding_member?'<span class="ml-1 px-2 py-0.5 bg-[#1C8A68] text-white f-mono text-[10px] rounded-[2px]">創設パートナー</span>':''}</span>
              <span class="f-mono text-xs px-2 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px]">${tier().toUpperCase()} / ${st.profile?.is_verified_corp?'法人認証済':(st.profile?.user_category==='corporation'?'法人審査確認中':'一般')} ${freeNow?'(会費無料期間中)':''}</span>
            </div>
            <div class="f-mono text-xs text-[#55626E]">${esc(st.user.email)}</div>
            <div class="flex flex-wrap gap-2 pt-2 text-xs">
              <button onclick="go('deals')" class="px-4 py-2.5 r-btn-navy">取引ルーム（${st.offers.length}件）</button>
              <button onclick="go('seller')" class="px-4 py-2.5 r-btn-primary">出品者ダッシュボード・口座設定</button>
              <button onclick="go('howto')" class="px-4 py-2.5 r-btn-outline">取引の進め方・FAQ</button>
              ${isAdmin() ? `<button onclick="go('admin')" class="px-4 py-2.5 r-btn-outline text-[#1C8A68] font-semibold">運営管理センター</button>` : ''}
            </div>
          </div>
          <div class="r-card p-5 space-y-3 text-xs sm:text-sm">
            <h2 class="font-bold text-[#101D2B] border-b border-[#DCE2DE] pb-2">スキ・保存した案件（${likedKeys.length}件）</h2>
            ${likedKeys.length ? likedKeys.map(k => {
              const [t, id] = k.split(':');
              const item = findItemByKindAndId(t, id);
              if (!item) return '';
              const act = t==='report'?`go('reports',{rId:'${id}'})`:`openDrawer('${t==='asset'?'part':'idea'}','${id}')`;
              return `<div class="flex justify-between items-center py-2 border-b border-[#DCE2DE] last:border-0"><span class="truncate pr-3 font-medium text-[#101D2B]">${esc(item.title)}</span><div class="flex gap-2 shrink-0 text-xs"><button onclick="toggleLike(event,'${t}','${id}')" class="text-[#55626E]">解除</button><button onclick="${act}" class="text-[#1C8A68] font-medium">開く →</button></div></div>`;
            }).join('') : `<p class="text-[#55626E]">保存した案件はまだありません。</p>`}
          </div>
          <div class="r-card p-5 space-y-3 text-xs sm:text-sm">
            <h2 class="font-bold text-[#101D2B] border-b border-[#DCE2DE] pb-2">受け取った取引評価（${myRevs.length}件）</h2>
            ${myRevs.length ? myRevs.map(r=>`<div class="py-2 border-b border-[#DCE2DE] last:border-0"><div class="font-semibold text-[#101D2B]">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)} <span class="text-[#55626E] font-normal">(${esc(r.reviewer_name)})</span></div>${r.comment?`<p class="text-[#55626E] mt-0.5">${esc(r.comment)}</p>`:''}</div>`).join('') : `<p class="text-[#55626E]">まだ評価はありません。</p>`}
          </div>
        `}
      </div>`;
  }
  // 14. 8-TAB ADMIN CONSOLE
  else if (st.sec === 'admin') {
    if (!isAdmin()) {
      app.innerHTML = `<div class="max-w-md mx-auto r-card p-8 text-center text-sm text-[#A63A3A]">運営アカウント（${ADMIN_EMAIL}）でのみアクセスできます。</div>`;
      return;
    }
    const stdCnt = st.adminProfiles.filter(u => u.plan === 'standard').length;
    const proCnt = st.adminProfiles.filter(u => u.plan === 'pro' || u.plan === 'enterprise').length;
    const foundingCnt = st.adminProfiles.filter(u => u.is_founding_member).length;
    const estMrr = freeNow ? 0 : (stdCnt * 2980 + proCnt * 9800);
    const postFreeMrr = stdCnt * 2980 + proCnt * 9800;
    const pendingCorp = st.adminProfiles.filter(u => u.user_category === 'corporation' && !u.is_verified_corp);

    const inqs = st.adminInquiries;
    const compCount = {}, mailCount = {};
    inqs.forEach(i => {
      const c = (i.company_name || '').trim().toLowerCase();
      const m = (i.email || '').trim().toLowerCase();
      if (c) compCount[c] = (compCount[c] || 0) + 1;
      if (m && m !== '-') mailCount[m] = (mailCount[m] || 0) + 1;
    });
    const isDup = i => (compCount[(i.company_name||'').trim().toLowerCase()] > 1) || (mailCount[(i.email||'').trim().toLowerCase()] > 1);
    const pendingInq = inqs.filter(i => normCrmStatus(i.sales_status) === '未対応');
    const overdueInq = inqs.filter(isOverdueLead);
    const dupInq = inqs.filter(isDup);
    const negotCnt = inqs.filter(i => ['商談中','提案済み','契約成立'].includes(normCrmStatus(i.sales_status))).length;
    const wonCnt = inqs.filter(i => normCrmStatus(i.sales_status) === '契約成立').length;
    const pipelineYen = inqs.filter(i => normCrmStatus(i.sales_status) !== '失注').reduce((a, b) => a + Number(b.expected_amount_yen || 0), 0);
    const srcMap = {};
    inqs.forEach(i => { const s = i.lead_source || i.inquiry_type || 'direct'; srcMap[s] = (srcMap[s] || 0) + 1; });

    const filteredInqs = st.crmFilter === 'pending' ? pendingInq
      : st.crmFilter === 'overdue' ? overdueInq
      : st.crmFilter === 'dup' ? dupInq : inqs;

    const q = st.adminSearch.toLowerCase();
    const tabs = [
      ['dashboard','1. 経営ダッシュボード'],
      ['crm',`2. 法人営業CRM(${inqs.length})`],
      ['users',`3. 会員・創設枠(${st.adminProfiles.length})`],
      ['offers',`4. 全取引(${st.offers.length})`],
      ['listings','5. 出品管理'],
      ['mod','6. 質問・評価'],
      ['news',`7. お知らせ配信(${st.adminAnnouncements.length})`],
      ['settings','8. 監査・半年無料設定']
    ];

    app.innerHTML = `
      <div class="mb-5 flex flex-wrap justify-between items-center gap-2">
        <div><span class="f-mono text-[10px] text-[#1C8A68] font-semibold">ADMIN CONSOLE · MYST CO., LTD.</span><h1 class="f-serif text-xl sm:text-2xl font-bold text-[#101D2B]">RELAY 運営管理センター</h1></div>
        <button onclick="loadAdminData().then(()=>{loadUserBundle();loadPublicData();renderMain();notify('最新データへ更新しました');})" class="px-3.5 py-2 r-btn-outline text-xs">最新データ再読込</button>
      </div>
      <div class="flex gap-1.5 overflow-x-auto no-sb border-b border-[#DCE2DE] mb-6">
        ${tabs.map(([k,l])=>`<button onclick="go('admin',{adminTab:'${k}'})" class="px-3.5 py-2.5 text-xs font-semibold border-b-2 shrink-0 ${st.adminTab===k?'border-[#1C8A68] text-[#1C8A68]':'border-transparent text-[#55626E]'}">${l}</button>`).join('')}
      </div>

      ${st.adminTab === 'dashboard' ? `
        <div class="space-y-6">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div class="r-card p-4"><span class="text-xs text-[#55626E] block">総会員数 / 創設確定</span><span class="f-mono text-xl font-bold text-[#101D2B]">${st.adminProfiles.length} 名</span><span class="text-[11px] text-[#1C8A68] block">創設枠: ${foundingCnt}/100社</span></div>
            <div class="r-card p-4"><span class="text-xs text-[#55626E] block">現在会費MRR / 終了後見込</span><span class="f-mono text-xl font-bold text-[#1C8A68]">¥${estMrr.toLocaleString()}</span><span class="text-[11px] text-[#55626E] block">終了後見込: ¥${postFreeMrr.toLocaleString()}/月</span></div>
            <div class="r-card p-4"><span class="text-xs text-[#55626E] block">未対応 / 期限超過CRM</span><span class="f-mono text-xl font-bold ${(pendingInq.length+overdueInq.length)?'text-[#A63A3A]':'text-[#101D2B]'}">${pendingInq.length} / ${overdueInq.length}</span></div>
            <div class="r-card p-4"><span class="text-xs text-[#55626E] block">法人審査待ち</span><span class="f-mono text-xl font-bold ${pendingCorp.length?'text-[#A63A3A]':'text-[#101D2B]'}">${pendingCorp.length} 社</span></div>
          </div>
          <div class="r-card p-5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div class="font-bold text-sm text-[#101D2B]">システム開始半年間無料ステータス：${freeNow ? '<span class="text-[#1C8A68]">適用中（会費¥0・手数料通常）</span>' : '<span class="text-[#55626E]">期間終了（通常有料期間）</span>'}</div>
              <div class="text-[#55626E] mt-0.5 f-mono">開始日 ${esc(st.siteSettings.launch_date)} 〜 無料期限 ${esc(st.siteSettings.free_until_date)} ／ サンプル表示: ${st.siteSettings.show_samples!==false?'ON（架空の記入例として明示中）':'OFF'}</div>
            </div>
            <div class="flex gap-2">
              <button onclick="go('admin',{adminTab:'news'})" class="px-3.5 py-2 r-btn-primary">お知らせを投稿する</button>
              <button onclick="go('admin',{adminTab:'settings'})" class="px-3.5 py-2 r-btn-outline">無料期間・サンプル設定</button>
            </div>
          </div>
          <div class="r-card p-5 space-y-3 text-xs">
            <h2 class="font-bold text-sm text-[#101D2B]">全データCSVエクスポート</h2>
            <div class="flex flex-wrap gap-2">
              <button onclick="downloadCsv('relay_crm.csv',['会社名','担当者','メール','流入','相談種別','ステータス','見込額','次回フォロー','メモ'],inqs.map(i=>[i.company_name,i.contact_name,i.email,i.lead_source,i.interest,normCrmStatus(i.sales_status),i.expected_amount_yen,i.next_followup_date,i.sales_memo]))" class="px-3.5 py-2 r-btn-primary">法人営業CRM CSV</button>
              <button onclick="downloadCsv('relay_users.csv',['ID','Email','表示名','法人名','プラン','法人認証','創設枠','停止','メモ'],st.adminProfiles.map(u=>[u.id,u.email,u.display_name,u.company_name,u.plan,u.is_verified_corp,u.is_founding_member,u.is_suspended,u.admin_note]))" class="px-3.5 py-2 r-btn-outline">会員一覧CSV</button>
              <button onclick="downloadCsv('relay_offers.csv',['ID','対象','スキーム','金額','状態','作成日時'],st.offers.map(o=>[o.id,findOfferTitle(o),o.offer_scheme,o.proposed_amount_yen,o.status,o.created_at]))" class="px-3.5 py-2 r-btn-outline">全取引一覧CSV</button>
              <button onclick="downloadCsv('relay_nda_audit.csv',['閲覧法人','アイデアID','規約版','同意日時'],st.adminFootprints.map(f=>[f.viewer_company_name,f.idea_id,f.nda_version,f.agreed_at]))" class="px-3.5 py-2 r-btn-outline text-[#1C8A68]">NDA監査ログCSV</button>
            </div>
          </div>
        </div>

      ` : st.adminTab === 'crm' ? `
        <div class="space-y-6 text-xs">
          <div class="grid grid-cols-2 md:grid-cols-5 gap-2.5">
            <div class="r-card p-3.5"><span class="text-[#55626E] block">相談・リクエスト総数</span><span class="f-mono text-lg font-bold text-[#101D2B]">${inqs.length}</span></div>
            <div class="r-card p-3.5"><span class="text-[#55626E] block">商談化率</span><span class="f-mono text-lg font-bold text-[#101D2B]">${inqs.length?Math.round(negotCnt/inqs.length*100):0}%</span></div>
            <div class="r-card p-3.5"><span class="text-[#55626E] block">契約成立数</span><span class="f-mono text-lg font-bold text-[#1C8A68]">${wonCnt} 社</span></div>
            <div class="r-card p-3.5"><span class="text-[#55626E] block">見込売上パイプライン</span><span class="f-mono text-lg font-bold text-[#1C8A68]">¥${pipelineYen.toLocaleString()}</span></div>
            <div class="r-card p-3.5"><span class="text-[#55626E] block">流入経路内訳</span><span class="f-mono text-[11px] block mt-0.5 truncate">${Object.entries(srcMap).map(([k,v])=>`${k}:${v}`).join(' / ') || '-'}</span></div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button onclick="st.crmFilter='all';renderMain()" class="px-3 py-1.5 border rounded-[4px] ${st.crmFilter==='all'?'bg-[#101D2B] text-white border-[#101D2B]':'bg-white border-[#DCE2DE]'}">すべて (${inqs.length})</button>
            <button onclick="st.crmFilter='pending';renderMain()" class="px-3 py-1.5 border rounded-[4px] ${st.crmFilter==='pending'?'bg-[#A63A3A] text-white border-[#A63A3A]':'bg-white border-[#DCE2DE]'}">未対応 (${pendingInq.length})</button>
            <button onclick="st.crmFilter='overdue';renderMain()" class="px-3 py-1.5 border rounded-[4px] ${st.crmFilter==='overdue'?'bg-[#A63A3A] text-white border-[#A63A3A]':'bg-white border-[#DCE2DE]'}">期限超過 (${overdueInq.length})</button>
            <button onclick="st.crmFilter='dup';renderMain()" class="px-3 py-1.5 border rounded-[4px] ${st.crmFilter==='dup'?'bg-[#1C8A68] text-white border-[#1C8A68]':'bg-white border-[#DCE2DE]'}">重複候補 (${dupInq.length})</button>
          </div>

          <form onsubmit="adminAddLead(event)" class="r-card p-5 space-y-3">
            <h2 class="font-bold text-sm text-[#101D2B]">買い手候補・営業先企業を手動追加</h2>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <input name="company_name" required placeholder="会社名 *" class="px-3 py-2 r-input"/>
              <input name="contact_name" placeholder="担当者名" class="px-3 py-2 r-input"/>
              <input name="email" placeholder="メールアドレス" class="px-3 py-2 r-input"/>
              <input name="lead_source" placeholder="流入経路 (例: 買い手ヒアリング)" class="px-3 py-2 r-input"/>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select name="sales_status" class="px-3 py-2 r-input">${SALES_STATUSES.map(s=>`<option>${s}</option>`).join('')}</select>
              <input name="proposed_plan" value="資産探索リクエスト / Pro創設" class="px-3 py-2 r-input"/>
              <input name="expected_amount_yen" type="number" value="9800" class="px-3 py-2 r-input f-mono"/>
              <input name="next_followup_date" type="date" class="px-3 py-2 r-input"/>
            </div>
            <div class="flex gap-2">
              <input name="sales_memo" placeholder="欲しい資産・予算・対応時間メモ..." class="flex-1 px-3 py-2 r-input"/>
              <button type="submit" class="px-4 py-2 r-btn-primary shrink-0">＋ 追加</button>
            </div>
          </form>

          <div class="space-y-3">
            ${filteredInqs.map(i => {
              const ov = isOverdueLead(i), dp = isDup(i), stNorm = normCrmStatus(i.sales_status);
              return `<div class="r-card p-4 space-y-2.5 ${ov?'border-[#A63A3A]':''}">
                <div class="flex flex-wrap justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] f-mono text-[10px] rounded-[2px]">${esc(i.lead_source || i.inquiry_type)}</span>
                    ${i.interest ? `<span class="px-1.5 py-0.5 bg-[#EEF5F2] text-[#0E241E] border border-[#CFE0D8] text-[10px] font-semibold rounded-[2px]">${esc(i.interest)}</span>` : ''}
                    ${ov?'<span class="px-1.5 py-0.5 bg-[#A63A3A] text-white font-bold text-[10px] rounded-[2px]">フォロー期限超過</span>':''}
                    ${dp?'<span class="px-1.5 py-0.5 r-badge-gold font-bold text-[10px]">重複候補</span>':''}
                    <strong class="text-sm text-[#101D2B]">${esc(i.company_name)}</strong>
                    <span class="text-[#55626E]">${esc(i.contact_name)} / ${esc(i.email)}</span>
                  </div>
                  <button onclick="adminDeleteItem('corporate_inquiries','${i.id}','営業先')" class="text-[#A63A3A] underline">削除</button>
                </div>
                ${i.message ? `<p class="p-2.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px] text-[#55626E] whitespace-pre-line">${esc(i.message)}</p>` : ''}
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select id="crm-st-${i.id}" class="px-2 py-1.5 r-input bg-white">${SALES_STATUSES.map(s=>`<option ${stNorm===s?'selected':''}>${s}</option>`).join('')}</select>
                  <input id="crm-pl-${i.id}" value="${esc(i.proposed_plan||'')}" placeholder="提案プラン・支援メニュー" class="px-2 py-1.5 r-input bg-white"/>
                  <input id="crm-am-${i.id}" type="number" value="${Number(i.expected_amount_yen||0)}" class="px-2 py-1.5 r-input bg-white f-mono"/>
                  <input id="crm-dt-${i.id}" type="date" value="${esc(i.next_followup_date||'')}" class="px-2 py-1.5 r-input bg-white"/>
                </div>
                <div class="flex gap-2">
                  <input id="crm-mm-${i.id}" value="${esc(i.sales_memo||'')}" placeholder="商談メモ・稼働時間記録..." class="flex-1 px-2.5 py-1.5 r-input"/>
                  <button onclick="adminUpdateLead('${i.id}')" class="px-4 py-1.5 r-btn-navy">保存</button>
                </div>
              </div>`;
            }).join('') || '<p class="text-[#55626E]">該当する営業先はありません。</p>'}
          </div>
        </div>

      ` : st.adminTab === 'users' ? `
        <div class="space-y-4">
          <input value="${esc(st.adminSearch)}" oninput="st.adminSearch=this.value;renderMain()" placeholder="名前・メール・法人名で検索..." class="w-full max-w-md px-3 py-2 r-input bg-white text-sm"/>
          <div class="space-y-2.5">${st.adminProfiles.filter(u => !q || `${u.display_name} ${u.email} ${u.company_name}`.toLowerCase().includes(q)).map(u => `
            <div class="r-card p-4 text-xs space-y-2.5 ${u.is_suspended?'opacity-60 border-[#A63A3A]':''}">
              <div class="flex flex-wrap justify-between gap-2">
                <div class="flex flex-wrap items-center gap-1.5">
                  <span class="font-bold text-sm text-[#101D2B]">${esc(u.display_name || '未設定')}</span>
                  ${u.company_name ? `<span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px]">${esc(u.company_name)}</span>` : ''}
                  ${u.user_category === 'corporation' && !u.is_verified_corp ? '<span class="px-1.5 py-0.5 r-badge-gold f-mono text-[10px] font-semibold">法人審査待ち</span>' : ''}
                  ${u.is_founding_member ? '<span class="px-1.5 py-0.5 bg-[#1C8A68] text-white f-mono text-[10px] rounded-[2px]">創設¥9,800</span>' : ''}
                  ${u.founding_forfeited ? '<span class="px-1.5 py-0.5 r-badge-sample f-mono text-[10px]">創設解約済(再契約¥14,800)</span>' : ''}
                  <span class="f-mono text-[#55626E]">${esc(u.email || u.id.slice(0,8))}</span>
                </div>
                <div class="flex flex-wrap gap-1.5 items-center">
                  <select onchange="adminUpdateUser('${u.id}',{plan:this.value},'プラン変更:'+this.value)" class="px-2 py-1.5 r-input f-mono">${['free','standard','pro','enterprise'].map(p=>`<option value="${p}" ${u.plan===p?'selected':''}>${p.toUpperCase()}</option>`).join('')}</select>
                  <button onclick="adminUpdateUser('${u.id}',{is_verified_corp:${!u.is_verified_corp}},'法人認証切替')" class="px-2.5 py-1.5 rounded-[4px] ${u.is_verified_corp?'bg-[#1C8A68] text-white':'border border-[#1C8A68] text-[#1C8A68] bg-white'}">${u.is_verified_corp?'✓ 法人認証済':'法人承認'}</button>
                  ${u.is_founding_member
                    ? `<button onclick="adminForfeitFounding('${u.id}','${esc(u.email||u.id)}')" class="px-2.5 py-1.5 r-btn-outline text-[#55626E]">創設解約</button>`
                    : `<button onclick="adminGrantFounding('${u.id}','${esc(u.email||u.id)}')" class="px-2.5 py-1.5 r-btn-navy">創設枠確定</button>`}
                  <button onclick="adminUpdateUser('${u.id}',{is_suspended:${!u.is_suspended}},'利用停止切替')" class="px-2.5 py-1.5 rounded-[4px] border ${u.is_suspended?'bg-[#A63A3A] text-white border-[#A63A3A]':'border-[#A63A3A] text-[#A63A3A] bg-white'}">${u.is_suspended?'停止解除':'BAN'}</button>
                </div>
              </div>
              <div class="flex gap-2"><input id="note-${u.id}" value="${esc(u.admin_note||'')}" placeholder="運営専用メモ（外部非公開）" class="flex-1 px-2.5 py-1.5 r-input"/><button onclick="adminUpdateUser('${u.id}',{admin_note:document.getElementById('note-${u.id}').value},'運営メモ保存')" class="px-3 py-1.5 r-btn-outline">保存</button></div>
            </div>`).join('')}</div>
        </div>

      ` : st.adminTab === 'offers' ? `
        <div class="space-y-2.5 text-xs">${st.offers.map(o => `
          <div class="r-card p-4 flex flex-col sm:flex-row justify-between gap-3">
            <div class="space-y-1"><div class="flex flex-wrap gap-1.5"><span class="px-2 py-0.5 bg-[#1C8A68] text-white rounded-[2px]">${esc(o.offer_scheme)}</span><span class="f-mono text-[#55626E]">${esc(fmtStatus(o.status))}</span>${o.proposed_amount_yen?`<span class="f-mono font-bold text-[#101D2B]">¥${Number(o.proposed_amount_yen).toLocaleString()}</span>`:''}</div><div class="font-bold text-sm text-[#101D2B]">${esc(findOfferTitle(o))}</div></div>
            <div class="flex flex-wrap gap-1.5 items-center shrink-0">
              <button onclick="go('deals',{dealId:'${o.id}'})" class="px-3 py-1.5 r-btn-navy">取引チャット</button>
              <button onclick="setOfferStatus('${o.id}','pending_admin')" class="px-2.5 py-1.5 r-btn-outline">開放</button>
              <button onclick="setOfferStatus('${o.id}','completed')" class="px-2.5 py-1.5 r-btn-primary">完了</button>
              <button onclick="deleteOfferAdmin('${o.id}')" class="px-2.5 py-1.5 border border-[#A63A3A] text-[#A63A3A] rounded-[4px]">削除</button>
            </div>
          </div>`).join('') || '<p class="text-[#55626E]">取引はまだありません。</p>'}</div>

      ` : st.adminTab === 'listings' ? `
        <div class="space-y-2.5 text-xs">${[
          ...st.ideas.filter(x=>!x.isSeed).map(x=>({kind:'idea',tag:'アイデア',id:x.id,title:x.title,sub:x.terms})),
          ...st.assets.filter(x=>!x.isSeed).map(x=>({kind:'asset',tag:'事業資産',id:x.id,title:x.title,sub:'¥'+Number(x.price).toLocaleString()})),
          ...st.reports.filter(x=>!x.isSeed).map(x=>({kind:'report',tag:'検死記事',id:x.id,title:x.title,sub:x.loss}))
        ].map(item => `<div class="r-card p-4 flex justify-between items-center gap-3"><div class="min-w-0"><span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px] mr-2">${item.tag}</span><span class="font-bold text-[#101D2B]">${esc(item.title)}</span><span class="ml-2 f-mono text-[#55626E]">${esc(item.sub)}</span></div><div class="flex gap-1.5 shrink-0"><button onclick="openEditModal('${item.kind}','${item.id}')" class="px-3 py-1.5 r-btn-outline">編集</button><button onclick="deleteListing('${item.kind}','${item.id}')" class="px-3 py-1.5 border border-[#A63A3A] text-[#A63A3A] rounded-[4px]">削除</button></div></div>`).join('') || '<p class="text-[#55626E]">DBに登録された実案件出品はまだありません。</p>'}</div>

      ` : st.adminTab === 'mod' ? `
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 text-xs">
          <div class="r-card p-5 space-y-3"><h2 class="font-bold text-sm text-[#101D2B]">公開質問監視（連絡先直書き自動検知）</h2>${st.adminQuestions.map(qm => { const leak = hasContactLeak(qm.body); return `<div class="p-3 border rounded-[4px] ${leak?'border-[#A63A3A] bg-[#A63A3A]/5':'border-[#DCE2DE] bg-[#F6F7F5]'} space-y-1"><div class="flex justify-between"><span class="font-semibold">${esc(qm.author_name)} ${leak?'<span class="text-[#A63A3A] font-bold">連絡先検知</span>':''}</span><button onclick="adminDeleteItem('listing_questions','${qm.id}','質問')" class="text-[#A63A3A] underline">削除</button></div><p>${esc(qm.body)}</p></div>`; }).join('') || '<p class="text-[#55626E]">質問なし</p>'}</div>
          <div class="r-card p-5 space-y-3"><h2 class="font-bold text-sm text-[#101D2B]">取引評価レビュー監視</h2>${st.adminReviews.map(rv => `<div class="p-3 border border-[#DCE2DE] bg-[#F6F7F5] rounded-[4px] space-y-1"><div class="flex justify-between"><span class="font-semibold">${'★'.repeat(rv.rating)} (${esc(rv.reviewer_name)})</span><button onclick="adminDeleteItem('user_reviews','${rv.id}','評価')" class="text-[#A63A3A] underline">削除</button></div><p>${esc(rv.comment||'コメントなし')}</p></div>`).join('') || '<p class="text-[#55626E]">評価なし</p>'}</div>
        </div>

      ` : st.adminTab === 'news' ? `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onsubmit="adminCreateAnnouncement(event)" class="lg:col-span-5 r-card p-5 space-y-3.5">
            <h2 class="font-bold text-sm text-[#101D2B] border-b border-[#DCE2DE] pb-2">新規お知らせを配信する</h2>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block font-medium mb-1">カテゴリ</label>
                <select name="category" class="w-full px-3 py-2 r-input">
                  <option value="今後の方針">今後の方針</option>
                  <option value="お知らせ">お知らせ</option>
                  <option value="料金・キャンペーン">料金・キャンペーン</option>
                  <option value="メンテナンス">メンテナンス</option>
                  <option value="新機能">新機能</option>
                </select>
              </div>
              <div>
                <label class="block font-medium mb-1">公開日</label>
                <input name="published_date" type="date" value="${todayIso()}" required class="w-full px-3 py-2 r-input f-mono"/>
              </div>
            </div>
            <div>
              <label class="block font-medium mb-1">タイトル <span class="text-[#A63A3A]">*</span></label>
              <input name="title" required placeholder="例：【重要】システム開始から半年間の会費無料について" class="w-full px-3 py-2 r-input"/>
            </div>
            <div>
              <label class="block font-medium mb-1">本文 <span class="text-[#A63A3A]">*</span></label>
              <textarea name="body" rows="5" required placeholder="お知らせの詳細を入力..." class="w-full px-3 py-2 r-input"></textarea>
            </div>
            <div class="flex flex-wrap gap-4 pt-1">
              <label class="flex items-center gap-1.5 font-medium"><input name="is_pinned" type="checkbox"/><span>上部にピン留め（固定）</span></label>
              <label class="flex items-center gap-1.5 font-medium text-[#1C8A68]"><input name="is_published" type="checkbox" checked/><span>すぐに公開する</span></label>
            </div>
            <button type="submit" class="w-full py-2.5 r-btn-primary text-xs font-semibold">お知らせを保存・配信する</button>
          </form>

          <div class="lg:col-span-7 space-y-3">
            <div class="flex justify-between items-center">
              <h2 class="font-bold text-sm text-[#101D2B]">配信済み・下書きお知らせ一覧（${st.adminAnnouncements.length}件）</h2>
              <button onclick="go('news')" class="text-[#1C8A68] hover:underline">公開ページを確認 →</button>
            </div>
            ${st.adminAnnouncements.map(a => `
              <div class="r-card p-4 space-y-2 ${!a.is_published ? 'opacity-65 bg-[#F6F7F5]' : ''}">
                <div class="flex flex-wrap justify-between items-center gap-2">
                  <div class="flex flex-wrap items-center gap-1.5">
                    <span class="f-mono text-[#55626E]">${esc(a.published_date)}</span>
                    <span class="px-2 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] rounded-[2px] font-medium">${esc(a.category)}</span>
                    ${a.is_pinned ? '<span class="px-1.5 py-0.5 r-badge-gold f-mono text-[10px] font-semibold">固定</span>' : ''}
                    <span class="px-1.5 py-0.5 rounded-[2px] f-mono text-[10px] ${a.is_published?'bg-[#1C8A68] text-white':'bg-[#55626E] text-white'}">${a.is_published?'公開中':'非公開'}</span>
                  </div>
                  <div class="flex flex-wrap gap-1.5">
                    <button onclick="adminToggleAnnouncement('${a.id}','is_pinned',${!a.is_pinned})" class="px-2 py-1 r-btn-outline">${a.is_pinned?'固定解除':'固定'}</button>
                    <button onclick="adminToggleAnnouncement('${a.id}','is_published',${!a.is_published})" class="px-2 py-1 r-btn-outline">${a.is_published?'非公開にする':'公開する'}</button>
                    <button onclick="openEditAnnouncementModal('${a.id}')" class="px-2.5 py-1 r-btn-navy">編集</button>
                    <button onclick="adminDeleteItem('announcements','${a.id}','お知らせ')" class="px-2 py-1 border border-[#A63A3A] text-[#A63A3A] rounded-[4px]">削除</button>
                  </div>
                </div>
                <div class="font-bold text-sm text-[#101D2B]">${esc(a.title)}</div>
                <p class="text-[#55626E] whitespace-pre-line line-clamp-3">${esc(a.body)}</p>
              </div>
            `).join('') || '<div class="r-card p-6 text-center text-[#55626E]">まだお知らせがありません。左のフォームから配信できます。</div>'}
          </div>
        </div>

      ` : `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 text-xs">
          <form onsubmit="adminSaveSettings(event)" class="lg:col-span-5 r-card p-5 space-y-4">
            <h2 class="font-bold text-sm text-[#101D2B] border-b border-[#DCE2DE] pb-2">サイト全体・半年無料・サンプル表示設定（即時反映）</h2>
            <div class="p-3 bg-[#EEF5F2] border border-[#CFE0D8] rounded-[4px] space-y-2.5">
              <div class="font-bold text-[#0E241E]">システム開始半年間・会費無料ルール設定</div>
              <div class="grid grid-cols-2 gap-2">
                <div><label class="block font-medium mb-1">システム開始日</label><input id="set-launch-date" type="date" value="${esc(st.siteSettings.launch_date||'2026-12-20')}" class="w-full px-2.5 py-1.5 r-input bg-white f-mono"/></div>
                <div><label class="block font-medium mb-1">会費無料終了日</label><input id="set-free-until" type="date" value="${esc(st.siteSettings.free_until_date||'2027-06-20')}" class="w-full px-2.5 py-1.5 r-input bg-white f-mono"/></div>
              </div>
              <p class="text-[11px] text-[#33403C]">※今日の日付が「会費無料終了日」を過ぎると、自動的に全ページが通常有料プラン表示・判定へ切り替わります。</p>
            </div>
            <div><label class="block font-medium mb-1">Pro法人創設枠・残り社数（排他制御RPCと自動連動）</label><input id="set-slots" type="number" value="${st.siteSettings.pro_remaining_slots}" class="w-full px-3 py-2 r-input f-mono"/></div>
            <label class="flex items-start gap-2 font-medium p-2.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px]">
              <input id="set-samples" type="checkbox" ${st.siteSettings.show_samples!==false?'checked':''} class="mt-0.5"/>
              <span><strong>架空の記入例（SAMPLEラベル付）を表示する</strong><span class="block text-[11px] text-[#55626E] font-normal">※実案件が0件の立ち上げ初期はONにしておくと、訪問者が掲載粒度や取引条件をイメージしやすくなります。</span></span>
            </label>
            <label class="flex items-center gap-2"><input id="set-b-en" type="checkbox" ${st.siteSettings.banner_enabled?'checked':''}/><span>追加のお知らせバナーを表示する</span></label>
            <div><label class="block font-medium mb-1">追加お知らせバナー文言</label><input id="set-b-txt" value="${esc(st.siteSettings.banner_text)}" placeholder="例：買い手企業からの事業資産探索リクエストを受付中です" class="w-full px-3 py-2 r-input"/></div>
            <label class="flex items-center gap-2 text-[#A63A3A] font-semibold"><input id="set-maint" type="checkbox" ${st.siteSettings.maintenance_mode?'checked':''}/><span>緊急メンテナンスモード（新規出品・オファー停止）</span></label>
            <button type="submit" class="w-full py-2.5 r-btn-primary">設定を保存してサイトへ即時反映</button>
          </form>
          <div class="lg:col-span-7 space-y-4">
            <div class="r-card p-5 space-y-2"><h2 class="font-bold text-sm text-[#101D2B]">全件NDA足跡監査ログ（${st.adminFootprints.length}件）</h2><div class="max-h-44 overflow-y-auto divide-y divide-[#DCE2DE]">${st.adminFootprints.map(f=>`<div class="py-1.5 flex justify-between"><span><strong>${esc(f.viewer_company_name)}</strong> (${esc(f.nda_version)})</span><span class="f-mono text-[#55626E]">${new Date(f.agreed_at).toLocaleString('ja-JP')}</span></div>`).join('') || '<p class="text-[#55626E]">記録なし</p>'}</div></div>
            <div class="r-card p-5 space-y-2"><h2 class="font-bold text-sm text-[#101D2B]">管理者操作履歴ログ（最新50件）</h2><div class="max-h-44 overflow-y-auto divide-y divide-[#DCE2DE]">${st.adminLogs.map(l=>`<div class="py-1.5 flex justify-between gap-2"><span><strong>${esc(l.action)}</strong> ${esc(l.target_info)}</span><span class="f-mono text-[#55626E] shrink-0">${new Date(l.created_at).toLocaleString('ja-JP')}</span></div>`).join('') || '<p class="text-[#55626E]">操作履歴なし</p>'}</div></div>
          </div>
        </div>
      `}`;
  }

  // Hook for relay-connect.js slots (Seller KYC card & Deal Proposal Workspace)
  if (typeof mountConnectSlots === 'function') mountConnectSlots();
}

async function selectDeal(id) {
  st.activeDealId = id; st.mobileDealView = 'chat';
  const newHash = `#deals/${id}`;
  if (location.hash !== newHash) history.pushState(null, '', newHash);
  await Promise.all([
    loadDealMsgs(id),
    typeof loadProposalsForActiveDeal === 'function' ? loadProposalsForActiveDeal() : Promise.resolve()
  ]);
  renderMain(); scrollDealChatToBottom();
}

// =========================================================================
// 11. DETAIL DRAWER, NDA & LEGAL MODALS
// =========================================================================
async function openDrawer(type, id) {
  st.drawerType = type; st.drawerId = id;
  const src = type === 'part' ? st.assets : st.ideas;
  const targetItem = src.find(x => String(x.id) === String(id));
  if (targetItem && !targetItem.isSeed) {
    await Promise.all([
      loadQuestions(type === 'part' ? 'asset' : 'idea', id),
      trackViewCount(type === 'part' ? 'assets' : 'ideas', targetItem)
    ]);
  }
  renderDrawer();
  document.getElementById('drawer').classList.replace('hidden', 'flex');
}
function closeDrawer() { st.drawerId = null; document.getElementById('drawer').classList.replace('flex', 'hidden'); }

function renderDrawer() {
  const box = document.getElementById('drawer-body');
  const freeNow = isSystemFreePeriod();
  if (st.drawerType === 'part') {
    const p = st.assets.find(x => x.id === st.drawerId); if (!p) return;
    const canBuy = !p.isSeed && (
      tier() === 'pro' ||
      isProVerified() ||
      ((tier() === 'standard' || (freeNow && Boolean(st.user))) && p.price <= 100000)
    );
    const sent = st.sentOffersMap[p.id];
    const { specs, rest } = extractAssetSpecs(p.items);
    const linkedRep = p.reportId ? st.reports.find(r => String(r.id) === String(p.reportId)) : null;

    box.innerHTML = `
      <div class="p-5 sm:p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[#DCE2DE] pb-3">
          <span class="f-mono text-xs text-[#1C8A68] font-semibold flex flex-wrap items-center gap-1.5">${sampleBadge(p)} ${esc(p.code)} · 検収保護（3〜60日設定可）</span>
          <div class="flex gap-1.5"><button onclick="copyShareUrl('market')" class="px-2.5 py-1 r-btn-outline text-xs">共有</button><button onclick="closeDrawer()" class="px-2.5 py-1 r-btn-outline text-xs">✕</button></div>
        </div>
        ${p.isSeed ? `<div class="r-card-sub px-3.5 py-2.5 text-xs text-[#55626E]"><strong>架空の記入例（サンプル）：</strong> 出品時の取引条件・納品物の記載粒度を示すモデルケースのため、購入申込・質問はできません。同種の事業資産をお探しの法人様は<button type="button" onclick="closeDrawer();openCorpRequest('【買い手リクエスト】欲しい事業資産（コード・レシピ・検証資料）の探索・紹介相談')" class="underline text-[#1C8A68] font-semibold ml-1">資産探索リクエスト</button>をご利用ください。</div>` : ''}
        <h2 class="f-serif text-lg font-bold text-[#101D2B] leading-snug">${esc(p.title)}</h2>
        <div class="f-mono text-xl font-bold text-[#101D2B]">¥${Number(p.price).toLocaleString()} <span class="text-xs font-normal text-[#55626E] block sm:inline">（税込 ／ Stripeカード・銀行振込対応）</span></div>
        <p class="text-xs sm:text-sm text-[#33403C] leading-relaxed whitespace-pre-line">${esc(p.summary)}</p>
        ${renderPublicMediaBlock(p)}

        ${specs.length ? `
          <div class="border border-[#DCE2DE] rounded-[5px] overflow-hidden text-xs">
            <div class="px-3 py-2 bg-[#F2F4F2] font-bold text-[#101D2B] border-b border-[#DCE2DE]">定型取引条件</div>
            <dl class="divide-y divide-[#DCE2DE] bg-white">
              ${specs.map(sp => `<div class="px-3 py-2 grid grid-cols-3 gap-2"><dt class="font-semibold text-[#55626E]">${esc(sp.label)}</dt><dd class="col-span-2 text-[#101D2B] font-medium">${esc(sp.val)}</dd></div>`).join('')}
            </dl>
          </div>` : ''}

        <div class="space-y-1.5">
          <h3 class="text-xs font-bold text-[#101D2B]">納品物・同梱内容</h3>
          <ul class="border-t border-[#DCE2DE] divide-y divide-[#DCE2DE] text-xs sm:text-sm">${(rest.length ? rest : (p.items||[])).map(i=>`<li class="py-2">・${esc(i)}</li>`).join('')}</ul>
        </div>

        ${linkedRep ? `
          <div class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px] flex items-center justify-between gap-2 text-xs">
            <div class="min-w-0">
              <span class="text-[10px] f-mono text-[#55626E] block">BACKGROUND REPORT</span>
              <span class="font-bold text-[#101D2B] line-clamp-1">${esc(linkedRep.title)}</span>
            </div>
            <button type="button" onclick="closeDrawer();go('reports',{rId:'${linkedRep.id}'})" class="px-3 py-1.5 r-btn-outline text-xs shrink-0">背景レポートを読む →</button>
          </div>` : ''}

        ${renderQABlock('asset', p.id, p.authorId, Boolean(p.isSeed))}
      </div>
      <div class="p-4 border-t border-[#DCE2DE] bg-white space-y-2">
        ${p.isSeed ? `<button type="button" onclick="closeDrawer();openCorpRequest('【買い手リクエスト】欲しい事業資産（コード・レシピ・検証資料）の探索・紹介相談')" class="w-full py-3 r-btn-navy text-xs">この分野の実案件を事務局に探索リクエストする（無料） →</button>`
        : sent ? `<button onclick="closeDrawer();go('deals')" class="w-full py-3 r-btn-primary text-xs">✓ 申込済 — 取引専用ルームを開く →</button>`
        : canBuy ? `<button onclick="sendOffer('asset','${p.id}','${p.authorId||''}','検収保護・Stripe自動送金取引',${p.price},false)" class="w-full py-3 r-btn-navy text-xs">購入申込して取引専用ルームを開く</button>`
        : `<button onclick="closeDrawer();go('${freeNow && !st.user ? 'mypage' : 'pricing'}')" class="w-full py-3 r-btn-primary text-xs">${freeNow && !st.user ? '無料ログインして購入申込へ進む' : '購入に必要な会員プラン・法人審査を確認する'}</button>`}
        <button type="button" onclick="closeDrawer();openHowToModal()" class="w-full py-2 text-[11px] text-[#55626E] hover:text-[#101D2B] underline">取引の進め方・検収保護ルール（3〜60日設定可）を確認する</button>
      </div>`;
  } else if (st.drawerType === 'idea') {
    const x = st.ideas.find(i => i.id === st.drawerId); if (!x) return;
    const sec = st.unlockedSecrets[x.id], unlocked = Boolean(sec || st.localUnlockedNda[x.id]);
    const sent = st.sentOffersMap[x.id];
    const core = sec ? `【核心設計】${sec.core_architecture}\n【収益ロジック】${sec.monetization_logic}` : x.core;
    box.innerHTML = `
      <div class="p-5 sm:p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-[#DCE2DE] pb-3">
          <span class="f-mono text-xs text-[#1C8A68] font-semibold flex flex-wrap items-center gap-1.5">${sampleBadge(x)} ${esc(x.code)} · ${esc(x.creator)}</span>
          <div class="flex gap-1.5"><button onclick="copyShareUrl('ideas')" class="px-2.5 py-1 r-btn-outline text-xs">共有</button><button onclick="closeDrawer()" class="px-2.5 py-1 r-btn-outline text-xs">✕</button></div>
        </div>
        ${x.isSeed ? `<div class="r-card-sub px-3.5 py-2.5 text-xs text-[#55626E]"><strong>架空の記入例（サンプル）：</strong> 公開パートとNDA限定パートの分け方を示すモデルケースです。自社課題での企画募集をご希望の企業様は<button type="button" onclick="closeDrawer();openCorpRequest('【共創スポンサー】自社課題テーマでの企画・アイデア公募（スポット公募相談）')" class="underline text-[#1C8A68] font-semibold ml-1">課題テーマ公募相談</button>をご利用ください。</div>` : ''}
        <h2 class="f-serif text-lg font-bold text-[#101D2B] leading-snug">${esc(x.title)}</h2>
        <div class="p-3.5 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[4px] text-xs sm:text-sm"><strong>希望条件：</strong><span class="f-mono">${esc(x.terms)}</span></div>
        <p class="text-sm leading-relaxed whitespace-pre-line">${esc(x.problem)}</p>
        ${renderPublicMediaBlock(x)}
        <div class="pt-3 border-t border-[#DCE2DE]">
          <h3 class="text-xs font-bold text-[#101D2B] mb-2">核心設計・収益ロジック（実名審査済法人・電磁的NDA限定）</h3>
          ${!isProVerified() && !isAdmin() ? `<div class="p-4 r-card-sub border-[#101D2B] text-xs sm:text-sm space-y-2.5"><p>マイスト株式会社による法人実名審査を通過した法人会員のみ、電磁的NDA同意後に閲覧可能です。</p><button onclick="closeDrawer();go('mypage',{authMode:'signup',authRole:'corporation'})" class="w-full py-2.5 r-btn-primary text-xs">法人アカウント登録（先着100社創設枠）へ →</button></div>`
          : !unlocked ? `<button onclick="st.pendingNdaId='${x.id}';document.getElementById('nda-modal').classList.replace('hidden','flex')" class="w-full py-3 r-btn-primary text-xs">電磁的NDAに同意して核心設計を開示する</button>`
          : `<div class="p-4 bg-[#F6F7F5] border border-[#1C8A68] rounded-[4px] text-sm whitespace-pre-line leading-relaxed">${esc(core || '核心設計開示済')}${sec?.private_pdf_path ? `<div class="mt-3"><button type="button" onclick="openPrivatePdf('${esc(sec.private_pdf_path)}')" class="inline-flex items-center gap-1.5 px-3.5 py-2 r-btn-primary text-xs">NDA限定 PDF資料を開く ↗</button></div>` : ''}</div>`}
        </div>
        ${renderQABlock('idea', x.id, x.authorId, Boolean(x.isSeed))}
      </div>
      <div class="p-4 border-t border-[#DCE2DE] bg-white space-y-2">
        ${x.isSeed ? `<button type="button" onclick="closeDrawer();openCorpRequest('【共創スポンサー】自社課題テーマでの企画・アイデア公募（スポット公募相談）')" class="w-full py-3 r-btn-navy text-xs">自社課題テーマでのアイデア公募を事務局に相談する →</button>`
        : sent ? `<button onclick="closeDrawer();go('deals')" class="w-full py-3 r-btn-primary text-xs">✓ オファー送信済 — 取引専用ルームを開く →</button>`
        : (isProVerified() || isAdmin()) && unlocked ? `
          <button onclick="sendOffer('idea','${x.id}','${x.authorId||''}','共同開発・スポンサー',${x.price||350000},${x.isMinor})" class="w-full py-3 r-btn-primary text-xs">共同開発オファーを送る</button>
          <button onclick="sendOffer('idea','${x.id}','${x.authorId||''}','企画買取',${x.price||200000},${x.isMinor})" class="w-full py-3 r-btn-outline text-xs">企画買取オファーを送る</button>`
        : `<p class="text-xs text-center text-[#55626E]">オファー送信には実名審査済法人でのNDA開示が必要です</p>`}
      </div>`;
  }
}

function closeNdaModal() { st.pendingNdaId = null; document.getElementById('nda-modal').classList.replace('flex', 'hidden'); }
async function confirmNdaUnlock() {
  const id = st.pendingNdaId; closeNdaModal();
  const item = st.ideas.find(x => x.id === id); if (!item) return;
  try {
    if (!item.isSeed && sb && st.user) {
      const { data, error } = await sb.rpc('sign_nda_and_unlock_idea', { p_idea_id: id });
      if (error) throw error;
      st.unlockedSecrets[id] = data;
    } else st.localUnlockedNda[id] = true;
    item.corps = (item.corps || 0) + 1;
    notify('電磁的NDAに同意し核心設計を開示しました（足跡記録済）。');
    renderDrawer(); renderMain();
  } catch (err) { notify('NDAエラー: ' + err.message); }
}

function openLegal(k) { st.legalKey = k || 'terms'; renderLegal(); document.getElementById('legal-modal').classList.replace('hidden', 'flex'); }
function closeLegal() { document.getElementById('legal-modal').classList.replace('flex', 'hidden'); }
function renderLegal() {
  document.getElementById('legal-tabs').innerHTML = Object.keys(LEGAL_DOCS).map(k=>`<button onclick="st.legalKey='${k}';renderLegal()" class="px-3 py-2.5 text-xs border-b-2 shrink-0 ${st.legalKey===k?'border-[#101D2B] bg-white font-semibold':'border-transparent text-[#55626E]'}">${LEGAL_DOCS[k].label}</button>`).join('');
  document.getElementById('legal-body').innerHTML = LEGAL_DOCS[st.legalKey].html;
}
