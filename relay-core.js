// =========================================================================
// RELAY MODULE 1: relay-core.js
// Config, Sample Data, Legal Docs (v2.2), State, Storage, Helpers,
// Draft Auto-Save, Action Badges, AI Listing Coach, Data Load, Actions
// =========================================================================

// =========================================================================
// 1. CONFIG & SUPABASE INIT
// =========================================================================
const SUPABASE_URL = 'https://pkwhrjrwukhtvidsovcj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_62UZlcqyPYSZckF7CpHweQ_rrfm3xas';
// フロント表示制御用（実DBの権限は Supabase RLS / SECURITY DEFINER RPC 側で制御）
const ADMIN_EMAIL = 'sota.inagaki@mystj.co.jp';
const SUPPORT_EMAIL = 'relay.mystj@gmail.com';
const PART_MIN_FEE = 5000;
const IDEA_MIN_FEE = 15000;
const SALES_STATUSES = ['未対応','初回連絡済み','商談中','提案済み','契約成立','失注'];
const READ_ANN_STORAGE_KEY = 'relay_read_ann_ids';
const GUIDE_PREFILL_KEY = 'relay_guide_prefill';
const SUBMIT_DRAFT_KEY_PREFIX = 'relay_submit_draft_v1_';
const CHECKLIST_STORAGE_PREFIX = 'relay_delivery_chk_v1_';

const PAGE_TITLES = {
  home: 'RELAY（relay-jp.com）｜事業資産の再活用・撤退検証・次世代共創（運営：マイスト株式会社）',
  howto: '取引の進め方・安心ポイント＆FAQ｜RELAY（マイスト株式会社）',
  overview: 'サービス概要・案件一覧｜RELAY（マイスト株式会社）',
  news: 'お知らせ・運営方針｜RELAY（マイスト株式会社）',
  corporate: '企業の皆様へ（資産探索リクエスト・課題公募）｜RELAY',
  partner: '創設パートナー企業募集（先着100社）｜RELAY',
  reports: '検死レポート（事業撤退・検証録）｜RELAY',
  market: '解体パーツ（再利用できる事業資産の売買）｜RELAY',
  ideas: '次世代アイデア（学生・個人と企業の共創企画）｜RELAY',
  deals: '取引専用ルーム｜RELAY',
  seller: '出品者ダッシュボード｜RELAY',
  submit: '無料出品デスク｜RELAY',
  pricing: '料金プラン・手数料ルール｜RELAY',
  mypage: 'マイページ｜RELAY',
  admin: '運営管理センター｜RELAY'
};

const DELIVERY_CHECKLIST_PRESETS = [
  'ソースコード / 制作データ一式の納品完了',
  'ドメイン・サーバー・アカウント等の移管手順共有',
  'DB定義書・構築手順書・運用マニュアルの納品',
  '旧顧客データ・個人情報・認証キーの完全消去確認',
  '権利形態（譲渡／利用許諾）の最終合意確認',
  'オンライン引き継ぎ面談（または質問対応）の実施'
];

const RELAY_FAQS = [
  {
    q: '決済した代金はいつ出品者に渡りますか？すぐ送金されませんか？',
    a: '決済（クレジットカードまたは銀行振込）の時点では、代金はStripeのプラットフォーム口座で安全に預かり（エスクロー保護）、出品者へはすぐ送金されません。納品報告後に、提案カードで当事者双方が合意した検収期間（3日〜最大60日・標準7〜30日）があり、買主が「検収OK」を押した時点（または異議なく検収期限を経過後）にStripe Connect経由で出品者口座へ自動送金されます。'
  },
  {
    q: '検収期間は何日ですか？事業資産の移管や動作確認に時間がかかる場合は？',
    a: '検収期間は一律固定ではなく、提案カード作成時に当事者間の合意で「3日〜最大60日」の範囲から自由に設定できます（例：資料・DBは7日、LPは14日、SaaSコードやドメイン移管を伴う事業資産は30〜60日）。数ヶ月にわたる大型の共同開発などは、フェーズごとに提案カードを分割して決済・検収する運用も可能です。'
  },
  {
    q: '銀行振込で決済した場合、着金確認はいつ反映されますか？',
    a: 'Stripeが発行する取引専用のバーチャル口座へお振込みいただくと、銀行営業時間内であれば通常数分〜数時間（夜間・土日祝は翌銀行営業日）で自動検知され、取引ルームのステータスが「入金済・納品待ち」へ切り替わります。'
  },
  {
    q: '18歳未満（高校生・高専生など）でも出品や売上受取ができますか？',
    a: 'はい、出品自体は無料・実名非公開で可能です。法人からオファーが届いた段階で事務局による親権者同意確認（2段階ゲート）を行います。また、売上を銀行口座で受け取る際はStripe規約に基づき、親権者（保護者）同席のうえ、保護者ご本人の身分証と保護者名義の銀行口座をStripe Connectへ登録いただくことで安全に自動送金を受けられます。'
  },
  {
    q: '検収期間中に「説明と違う・ファイルが欠けている」などの問題が起きたら？',
    a: '検収期間中に取引ルーム上部の「重大欠陥を申告（送金一時停止）」ボタンを押すと、自動送金が即座にロックされ、マイスト株式会社 RELAY運営事務局が確認に入ります。緊急サポートボタンからも直接事務局へ連絡可能です。'
  },
  {
    q: '電磁的NDA（秘密保持誓約）に違反してアイデアを無断利用された場合は？',
    a: 'アイデアの核心設計は、マイスト株式会社の法人実名審査を通過した企業のみが閲覧でき、同意ボタン押下と同時に法人名・日時・規約バージョンが改ざん不能な監査ログとして出品者ダッシュボードへ即時記録されます（有効期間3年）。万一違反疑義が生じた場合、当社は会員資格停止および法的措置に必要な監査ログ一式を開示します。'
  },
  {
    q: '手数料はいつ・どちらが負担しますか？',
    a: '出品やアカウント登録は無料です。成約時のみ以下の手数料が発生します：①解体パーツ売買は成約額の15%（最低¥5,000・税込）を出品者受取額から自動控除、②アイデア買取は買主企業が買取額の15%（最低¥15,000・税込）を上乗せ負担（出品者は全額受取）、③共同開発契約は買主企業が¥55,000（予算100万円以上は¥110,000・税込）を負担します。'
  },
  {
    q: '決済前や決済後のキャンセル・返金はできますか？',
    a: '提案カードの決済前であればいつでも無料で取り下げ・再提案が可能です。決済後は原則として当事者双方の合意または合意した検収期間内（3日〜最大60日）の重大欠陥（事前説明と著しく異なる場合等）が確認された場合に限り、Stripe経由での返金手続きを行います。'
  },
  {
    q: 'クレジットカード情報はRELAYのサーバーに保存されますか？',
    a: 'いいえ。決済処理はすべて世界基準の決済基盤であるStripe社が直接処理するため、RELAY（マイスト株式会社）のサーバーにカード番号や口座パスワードが保存されることは一切ありません。'
  }
];

const sb = window.supabase?.createClient ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY) : null;

// =========================================================================
// 2. SAMPLE DATA（架空の記入例・モデルケース） & LEGAL DOCS（第2.2版・Stripe Connect/保護者KYC同期）
// =========================================================================
const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 'default-ann-1',
    category: '今後の方針',
    title: '【重要】システム開始から半年間、年会費・月額会費を無料にします（取引手数料は通常適用）',
    body: 'RELAY（運営：マイスト株式会社）ではサービス開始から6ヶ月間の固定期間に限り、年会費・月額会費を無料（¥0）といたします。\n\n・無料期間は「ご登録日から半年間」ではなく「本システム開始日から半年間」です。システム開始から半年経過後にご利用を開始される場合は、初月から通常の有料プラン料金が適用されます。\n・無料対象は年会費・月額会費のみです。成約時の取引・仲介手数料（事業資産パーツ15%・最低¥5,000／アイデア買取15%・最低¥15,000／共同開発¥55,000〜）および個別探索・公募支援費は無料期間中も通常通り適用されます。',
    published_date: '2026-12-20',
    is_pinned: true,
    is_published: true
  }
];

const SEED_REPORTS = [
  { id: 'seed-r1', code: 'AUT-01', cat: '飲食・実店舗', term: '14ヶ月撤退', inv: '¥17,800,000', loss: '-¥16,200,000', views: 3640, partId: 'seed-p2', isSeed: true, isPublished: true, seedLikes: 22,
    title: '自家焙煎カフェ14ヶ月撤退の検死——豆リピート率52%でも資金枯渇した「坪家賃過大と焙煎機稼働率22%」',
    lead: '580万円の輸入焙煎機を導入し高評価を得ながら、客席圧迫と回転誤算で累積1,620万円の純損失に至った検証記録（架空の記入例）。',
    freeBody: '駅徒歩6分の16坪物件で開業。奥4坪を焙煎区画に割いた結果、客席が14席に減少し機会損失が常態化。一方、直輸入生豆の原価率は24%と優秀で、ECや既存店へのレシピ移植なら利益を出しやすい資産が残された。',
    proAnalysis: '損益分岐月商228万円に対し14席では月商154〜192万円が上限。最適化した12種の焙煎温度曲線と直輸入商社4社の取引条件を切り出しパーツ（MK-102：¥85,000）として出品。',
    pl: [['開業2ヶ月','¥1,920,000','¥518,000','¥1,960,000','-¥558,000'],['開業8ヶ月','¥1,540,000','¥395,000','¥1,820,000','-¥675,000'],['最終14ヶ月','¥1,740,000','¥417,000','¥1,660,000','-¥337,000']] },
  { id: 'seed-r2', code: 'AUT-02', cat: 'D2C・サブスク', term: '11ヶ月撤退', inv: '¥9,500,000', loss: '-¥8,400,000', views: 2980, partId: 'seed-p3', isSeed: true, isPublished: true, seedLikes: 18,
    title: '睡眠ケアD2Cサブスク11ヶ月撤退——初回980円施策の2回目離脱68%と獲得単価1.4万円の解剖',
    lead: '3回目以降の継続率84%に達しながら、広告CPA高騰で運転資金が限界を迎えた11ヶ月の月次PL記録（架空の記入例）。',
    freeBody: '国内GMP工場と独自配合サプリを開発。初回980円LPは割引目当て層の2回目解約が68%発生。42本の広告ABテスト結果と継続者50名のデプス調査データは即戦力資料として再利用可能。',
    proAnalysis: 'LTV確定前に月120万円の広告を投下し先行赤字が膨張。初回3,480円へ切替えた最終月に単月黒字化（+4万円）するも資金枯渇。広告ABテストDB（MK-103）と薬機法クリア済LP（MK-104）を分割出品。',
    pl: [['開業3ヶ月','¥980,000','¥410,000','¥1,420,000','-¥850,000'],['開業7ヶ月','¥1,650,000','¥580,000','¥1,510,000','-¥440,000'],['最終11ヶ月','¥1,390,000','¥460,000','¥890,000','+¥40,000']] },
  { id: 'seed-r3', code: 'AUT-03', cat: 'SaaS・開発', term: '18ヶ月中断', inv: '¥5,600,000', loss: '-¥4,900,000', views: 4310, partId: 'seed-p1', isSeed: true, isPublished: true, seedLikes: 14,
    title: '個人サロン向けLINE予約カルテSaaSの検死——月次解約率1.9%でも月額¥3,980では直販CACを回収不能',
    lead: '導入62店舗から高評価を得たReact/Supabase予約基盤が、獲得コスト5.8万円の壁で営業停止するまで（架空の記入例）。',
    freeBody: 'LINE上で予約から写真カルテまで完結するSaaSを開発。月次継続率は98.1%と高水準だったが、低単価ゆえ直販CAC回収に15ヶ月を要し資金限界へ。既存店舗網を持つ企業への移植に適している。',
    proAnalysis: 'サーバー原価は月3.6万円以下。美容ディーラーや決済端末会社がバンドル提供すれば新規獲得費を抑えて黒字化可能。本番ソースコード一式（MK-101：¥480,000）を著作権譲渡付きで出品。',
    pl: [['開業4ヶ月','¥95,520','¥28,000','¥490,000','-¥422,480'],['開業12ヶ月','¥214,920','¥34,000','¥420,000','-¥239,080'],['最終18ヶ月','¥246,760','¥36,000','¥260,000','-¥49,240']] }
];

const SEED_PARTS = [
  { id: 'seed-p1', code: 'MK-101', cat: 'ソースコード', price: 480000, views: 2840, reportId: 'seed-r3', isSeed: true, seedLikes: 16,
    title: '予約＆電子カルテSaaS 本番ソースコード一式（React / Supabase / LINE API）',
    summary: '62店舗で実稼働した予約・カルテ・定期課金の本番コード一式。ゼロから開発する場合に比べ初期開発約3〜4ヶ月分の短縮を想定（架空の記入例）。',
    items: ['【権利形態】著作権譲渡（独占）','【引き継ぎ】オンライン面談90分×1回＋設計書','【削減目安】初期開発約3〜4ヶ月・外注費約250万円相当を圧縮','【データ確認】個人情報・旧顧客データ完全消去済','TypeScript + Tailwind + Supabase 全ソースコード','LINE自動リマインド・LIFF予約・Stripe課金モジュール'] },
  { id: 'seed-p2', code: 'MK-102', cat: 'レシピ・仕入先', price: 85000, views: 1790, reportId: 'seed-r1', isSeed: true, seedLikes: 14,
    title: '自家焙煎カフェ 独自ブレンド焙煎プロファイル12種 ＆ 直輸入商社4社リスト',
    summary: '14ヶ月間の焙煎検証データと小ロット対応インポーター4社の取引条件資料。新規カフェ・EC立ち上げ時の試作期間を短縮（架空の記入例）。',
    items: ['【権利形態】非独占利用許諾（商用可）','【引き継ぎ】資料一式納品＋チャット質問対応（7日間）','【削減目安】生豆開拓・焙煎試作の検証約2ヶ月分を短縮','【データ確認】個人情報・旧顧客データ完全消去済','焙煎温度・排気曲線データ12種','小ロット30kg対応・生豆商社4社の取引条件表','16坪店舗の実測回転率・損益分岐Excelシミュレーター'] },
  { id: 'seed-p3', code: 'MK-103', cat: '調査DB・検証録', price: 35000, views: 1530, reportId: 'seed-r2', isSeed: true, seedLikes: 12,
    title: '睡眠ケアD2C 広告ABテスト42本の実測CPA相関DB ＆ 継続顧客50名調査録',
    summary: '広告費約800万円を投じて検証した42訴求のCPA・2回目継続率データと匿名化済み購買動機集計（架空の記入例）。',
    items: ['【権利形態】非独占利用許諾（社内活用可）','【引き継ぎ】データファイル納品のみ（定型取引）','【削減目安】初期テスト広告の無駄打ちリスクを軽減','【データ確認】個人情報・旧顧客データ完全消去済','広告42本のCTR・CPA・2回目継続率シート','3回以上継続ユーザー50名の匿名アンケート集計','初回価格別LTV比較シミュレーション表'] },
  { id: 'seed-p4', code: 'MK-104', cat: 'LP・デザイン', price: 190000, views: 1210, reportId: 'seed-r2', isSeed: true, seedLikes: 10,
    title: '薬機法リーガルチェック通過済 機能性D2Cランディングページ一式',
    summary: 'CVR 3.8%を記録した薬機法監修済LPデザイン・コード・同梱チラシ一式。健康食品D2Cの立ち上げ工数を圧縮（架空の記入例）。',
    items: ['【権利形態】著作権譲渡（独占・商材名差替要）','【引き継ぎ】オンライン面談60分×1回＋Figma納品','【削減目安】LP構成・薬事チェック期間約1.5ヶ月分を短縮','【データ確認】個人情報・旧顧客データ完全消去済','薬事監修クリア済のLP構成案＆Figmaデータ','レスポンシブHTML/CSSコード＆離脱防止フォーム','同梱ステップチラシ3種入稿データ'] }
];

const SEED_IDEAS = [
  { id: 'seed-i1', code: 'NXT-101', seg: '高校生（18歳未満）', creator: '高校2年生・個人開発（17歳）', isMinor: true, askType: 'codev', price: 350000,
    terms: '開発支援スポンサー ¥350,000 ＋ ロイヤリティ 7%', views: 2140, corps: 24, isSeed: true, seedLikes: 28,
    title: '部活遠征・地方大会の「貸切バス空席・荷物枠」を近隣校同士で相乗り最適化する配車マッチング',
    problem: '地方高校の部活遠征では15名規模でも大型バス1台（日額14〜18万円）を借り切るしかなく部費が高騰。県内14校調査で同日・同方面遠征が年間38%重複する構造に着目（架空の記入例）。',
    core: '【NDA保護・核心設計】①公開大会日程PDFから同方面校を自動抽出するPythonルートクラスタリング試作コード ②道路運送法に抵触せず複数校乗合運行できる旅行業連携スキーム図 ③県内バス会社3社の見積回答書。' },
  { id: 'seed-i2', code: 'NXT-102', seg: '高専生', creator: '高専4年生・機械情報工学科（19歳）', isMinor: false, askType: 'both', price: 280000,
    terms: '企画買取 ¥280,000 または 共同開発＋ロイヤリティ 8%', views: 1890, corps: 21, isSeed: true, seedLikes: 23,
    title: '町工場の金属・アクリル端材をスマホ撮影から寸法解析し、全国ロボコン部へ直販するAIマッチング',
    problem: '町工場が産廃費を払って処分するアルミ端材と、材料費高騰に苦しむ高専ロボコン部・試作開発者を直結する仕組み（架空の記入例）。',
    core: '【NDA保護・核心設計】①基準マーカー横に端材を置いて撮影するだけで外寸・板厚をJSON化する画像解析スクリプト（誤差±0.8mm） ②産廃費削減により送料工場負担でも利益が出る価格表 ③全国高専部活リスト。' },
  { id: 'seed-i3', code: 'NXT-103', seg: '大学生', creator: '地方国立大3年・建築学専攻（21歳）', isMinor: false, askType: 'buyout', price: 180000,
    terms: '企画・防音施工設計図一式買取 ¥180,000', views: 1420, corps: 15, isSeed: true, seedLikes: 18,
    title: '地方の空きガレージを初期費用19万円で「無人スマートロック防音スタジオ」へ転用する標準施工パッケージ',
    problem: '地方で月1万円以下で放置される鉄骨ガレージと、放課後に楽器練習やDIYができる場所がない学生120名調査から着想（架空の記入例）。',
    core: '【NDA保護・核心設計】①原状回復可能な入れ子式遮音パネルDIY資材BOM表（-32dB減衰・原価18.6万円） ②予約連動スマートロック＆電流センサー検知フロー ③1時間450円貸しで3.8ヶ月回収モデル。' }
];

const LEGAL_DOCS = {
  terms: {
    label: '1. 利用規約（全10条）',
    html: `<div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#DCE2DE]"><h3 class="f-serif text-base font-bold text-[#101D2B]">RELAY 利用規約（正式版・全10条）</h3><span class="f-mono text-[11px] text-[#55626E]">制定：2026年12月20日 ／ 改定：2026年12月24日（第2.3版）</span></div>
    <p><strong>第1条（目的・運営主体）</strong> 本規約は、マイスト株式会社（RELAY運営事務局、以下「当社」）が運営する事業資産再活用・撤退検証・次世代共創プラットフォーム「RELAY」（以下「本サービス」）の利用条件を定めるものです。本サイト内のモーダルおよび法務ページ（legal.html）では本規約（第2.3版）を正式版として統一適用します。</p>
    <p><strong>第2条（法人審査・未成年保護および保護者本人確認）</strong> 法人向け機能（NDA開示・オファー送信等）の利用には当社による法人実名審査を実施します。18歳未満の会員による出品には親権者同意2段階ゲートを必須適用し、Stripe Connectを用いた売上受取口座・本人確認（KYC）登録においては、親権者（法定代理人）が同席のうえ、親権者ご本人の本人確認書類および親権者名義の銀行口座を登録するものとします。</p>
    <p><strong>第3条（料金プラン・システム開始半年無料ルール・創設枠条件）</strong> 本システム開始日（2026年12月20日）から6ヶ月間の固定期間（2027年6月20日まで）に限り、年会費・月額会費を無料（¥0）とします。当該固定無料期間は各会員の登録日から起算されるものではなく、期間終了後に利用を開始する場合は初月から通常の有料プラン料金（Free ¥0／Standard 月額¥2,980／Pro 定価¥14,800・創設先着100社¥9,800／Enterprise 月額¥49,800〜、いずれも税込）が適用されます。なお、<strong>無料期間中であっても第5条・第6条に定める成約時の取引手数料および個別支援費用（資産探索・課題公募等）は通常通り発生します。</strong>創設枠（¥9,800）は先着100社限定で契約継続中適用され、満枠後および解約後の再契約は通常価格¥14,800となります。</p>
    <p><strong>第4条（15%還元プール）</strong> 有料期間における月額・年会費純売上の15%を検死レポート執筆者へ有効精読シェアに応じ按分還元します。</p>
    <p><strong>第5条（事業資産パーツ売買・取引条件明示・検収期間）</strong> 最低出品価格は¥30,000（税込）とし、出品者は権利形態（著作権譲渡／利用許諾、独占／非独占）、納品物、引き継ぎ範囲、および個人情報消去済である旨を明示するものとします。買主による受領後、提案カードにて当事者間で合意した検収期間（3暦日〜最大60暦日、未指定時は7暦日）以内の重大欠陥（説明と著しく異なる場合）のみ異議申し立て・返金対象とします。仲介手数料は成約額の<strong>15%（最低手数料¥5,000・税込）</strong>とし、精算時に控除します。</p>
    <p><strong>第6条（アイデア成約手数料・個別共創支援）</strong> 企画買取時は買取額の15%（最低¥15,000・税込）を買主企業が負担し、出品者は買取額全額を受領します。共同開発契約時は¥55,000（予算100万円以上は¥110,000・税込）を買主企業が負担します。企業テーマによる独自課題公募や個別探索支援については別途合意する見積条件を適用します。</p>
    <p><strong>第7条（Stripe Connectによる代理受領・自動送金・保護者本人確認）</strong> 本サービス上の取引代金決済および出品者への報酬送金には、ストライプジャパン株式会社が提供する「Stripe Connect（Express）」を利用します。出品者は、当社が買主からの取引代金を代理受領する権限を当社に付与し、当社およびStripe社の規定に従い所定の本人確認および受取銀行口座登録を完了するものとします。決済完了後、納品報告から当事者間で合意した検収期間（3暦日〜最大60暦日）を経て、買主の検収承認または異議申立てなく検収期間が満了した時点で、所定の取引手数料を控除した残額をStripe Connect経由で出品者の登録口座へ自動送金（Transfer）します。なお、<strong>18歳未満の出品者が売上金を受領する場合、親権者（法定代理人）がStripe Connect上の受取アカウント所有者（代表者）となり、親権者自身の本人確認書類および銀行口座を登録するものとします。</strong>（最長保有6ヶ月未満ルール準拠）</p>
    <p><strong>第8条（直接取引・中抜き禁止）</strong> 本サービス経由で知り得た当事者間で当社の仲介を故意に回避する直接取引を禁じます。悪質な違反が確認された場合、本来手数料相当額および損害賠償を請求する場合があります。</p>
    <p><strong>第9条（AI支援機能の位置づけ・免責）</strong> 出品画面のAI出品コーチ機能は文章作成および買い手視点の自主点検を補助するものであり、当社による正式な法人審査・法務監査・成約保証を意味するものではありません。当社の損害賠償責任は故意または重過失を除き過去3ヶ月の受領額を上限とします。</p>
    <p><strong>第10条（準拠法・管轄裁判所）</strong> 本規約は日本法に準拠し、本サービスに関する紛争は<strong>東京地方裁判所またはさいたま地方裁判所</strong>を第一審の専属的合意管轄裁判所とします。</p>`
  },
  nda: {
    label: '2. 電磁的NDA',
    html: `<div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#DCE2DE]"><h3 class="f-serif text-base font-bold text-[#101D2B]">電磁的秘密保持特約（NDA・全4条）</h3><span class="f-mono text-[11px] text-[#55626E]">第2.3版 · 2026年12月24日改定</span></div>
    <p><strong>第1条（成立・足跡通知）</strong> 審査済法人会員が同意ボタンを押下した時点で法的拘束力のある秘密保持契約が成立し、法人名・日時が出品者ダッシュボードへ即時記録されます。</p>
    <p><strong>第2条（秘密情報の対象）</strong> NDAゲート通過後に開示される核心設計・試作コード・収益ロジック・添付非公開PDF全般を対象とします（公知情報および独自開発済の情報を除く）。</p>
    <p><strong>第3条（目的外使用・第三者開示の禁止）</strong> RELAY上での買取・共同開発検討以外の目的での使用、自社無断開発、無断特許出願、第三者への開示・漏洩を固く禁じます。</p>
    <p><strong>第4条（有効期間3年・監査ログ開示）</strong> 初回開示日から3年間存続します。違反の疑義が生じた場合、当社は会員資格停止および法的措置に必要な監査ログ一式を当事者または代理人に開示できるものとします。</p>`
  },
  minor: {
    label: '3. 18歳未満ルール',
    html: `<div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#DCE2DE]"><h3 class="f-serif text-base font-bold text-[#101D2B]">18歳未満・親権者同意＆保護者KYCルール</h3><span class="f-mono text-[11px] text-[#55626E]">第2.3版 · 2026年12月24日改定</span></div>
    <p><strong>第1段階（出品時）：</strong> 本人登録のみで無料出品可能です。安全保護のため、本名・具体的な学校名・制服写真・自宅住所・個人連絡先は公開欄に掲載できません。</p>
    <p><strong>第2段階（オファー到着時）：</strong> 法人からのオファー到着後、交渉チャット開放前に当社事務局が所定の「親権者同意書」および親権者本人への意思確認を実施します。確認完了まで当事者間の直接やり取りはロックされます。</p>
    <p><strong>第3段階（売上受取・Stripe Connect本人確認）：</strong> 18歳未満の出品者が報酬を受け取る際は、Stripe規約に基づき<strong>親権者（法定代理人）同席のうえ、親権者ご本人の氏名・生年月日・住所・本人確認書類（運転免許証・マイナンバーカード等）および親権者名義の銀行口座</strong>をStripe Connect（Express）へ登録いただきます。</p>
    <pre class="p-3 bg-[#F6F7F5] border border-[#DCE2DE] f-mono text-[11px] whitespace-pre-wrap rounded-[4px]">親権者同意書（マイスト株式会社 RELAY運営事務局 御中）\n未成年出品者氏名・生年月日・対象案件IDに対し、法人会員との条件交渉・契約締結・Stripe Connect（親権者名義KYC/口座）による報酬受領に同意いたします。\n同意日：2026年 月 日 / 親権者署名・続柄・連絡先：</pre>`
  },
  tokushoho: {
    label: '4. 特商法表記',
    html: `<div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#DCE2DE]"><h3 class="f-serif text-base font-bold text-[#101D2B]">特定商取引法に基づく表記</h3><span class="f-mono text-[11px] text-[#55626E]">2026年12月24日更新</span></div>
    <table class="w-full border border-[#DCE2DE] text-xs"><tbody class="divide-y divide-[#DCE2DE]">
      <tr><th class="p-2.5 bg-[#F2F4F2] w-36 text-left">運営事業者 / 責任者</th><td class="p-2.5">マイスト株式会社（RELAY運営事務局） / 取締役 稲垣聡太</td></tr>
      <tr><th class="p-2.5 bg-[#F2F4F2] text-left">所在地 / 電話番号</th><td class="p-2.5">〒334-0073 埼玉県川口市赤井1283 / TEL: 048-282-1871（平日10:00〜17:00・お問い合わせは原則メールにて受付）</td></tr>
      <tr><th class="p-2.5 bg-[#F2F4F2] text-left">URL / メール</th><td class="p-2.5 f-mono">https://relay-jp.com / relay.mystj@gmail.com</td></tr>
      <tr><th class="p-2.5 bg-[#F2F4F2] text-left">料金・手数料</th><td class="p-2.5">システム開始から半年間（2027年6月20日まで）は年会費・月額会費無料（期間終了後は Free ¥0 / Std ¥2,980 / Pro定価¥14,800・創設¥9,800 / Ent ¥49,800〜）。※無料期間中も事業資産パーツ仲介手数料15%（最低¥5,000・税込）、アイデア成約手数料（買主企業負担）、および個別探索・公募支援費は通常適用されます。</td></tr>
      <tr><th class="p-2.5 bg-[#F2F4F2] text-left">支払方法・精算</th><td class="p-2.5">Stripe Checkout（クレジットカード／専用口座への銀行振込）または請求書払い。決済代金はプラットフォームにて一時預かり（エスクロー保護）し、納品後、当事者間で合意した検収期間（3暦日〜最大60暦日）内の検収完了（または異議なく期間満了）後にStripe Connect（Express）を通じて出品者（18歳未満は親権者名義）登録口座へ自動送金します。</td></tr>
      <tr><th class="p-2.5 bg-[#F2F4F2] text-left">返金・検収</th><td class="p-2.5">会費課金開始後の日割返金不可。事業資産パーツは合意した検収期間（3暦日〜最大60暦日）以内の重大欠陥の申告・確認時のみ送金停止および返金対象となります。</td></tr>
    </tbody></table>`
  },
  privacy: {
    label: '5. プライバシー・AI送信',
    html: `<div class="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-[#DCE2DE]"><h3 class="f-serif text-base font-bold text-[#101D2B]">プライバシーポリシー（外部AI・決済送信範囲規定を含む）</h3><span class="f-mono text-[11px] text-[#55626E]">第2.3版 · 2026年12月24日改定</span></div>
    <p><strong>1. 取得・管理する情報</strong> マイスト株式会社（RELAY運営事務局）は、会員情報、法人審査情報、法人お問い合わせ情報、18歳未満会員の親権者同意書、および電磁的NDA閲覧足跡ログを適法かつ厳重に管理します。18歳未満の本名・学校名・連絡先は親権者同意完了まで第三者へ一切開示しません。</p>
    <p><strong>2. 決済・本人確認情報の取り扱い（Stripe社連携）</strong> クレジットカード情報およびStripe Connect（Express）上の本人確認書類・銀行口座情報はストライプジャパン株式会社の安全な環境で直接処理され、当社のサーバーではカード番号や身分証画像原本を保持しません。</p>
    <p><strong>3. AI出品支援機能における外部AIへの送信範囲</strong> 出品デスク内の「AI出品コーチ（文章作成支援・買い手目線プレチェック）」ボタンを押下した際に限り、当該AI入力欄および出品フォーム下書きテキストが文章生成の目的で外部AI API（Google Gemini API / Supabase Edge Functions経由）へ送信されます。<strong>AI入力欄には本名・学校名・住所・電話番号・メールアドレス・秘密の認証キー等の個人情報を入力しないでください。</strong>なお、AIボタンを押さない通常の出品、非公開ストレージ内の添付PDF、取引ルーム内のチャット履歴が外部AIへ自動送信されることはありません。</p>
    <p><strong>4. お問い合わせ窓口</strong> 個人情報の開示・訂正・削除請求窓口：マイスト株式会社 RELAY運営事務局（relay.mystj@gmail.com）</p>`
  }
};

// =========================================================================
// 3. STATE
// =========================================================================
const st = {
  sec: 'home', rId: null, mCat: 'すべて', iFilter: 'すべて',
  searchQ: '', sortBy: 'new',
  submitType: 'idea', submitPricePreview: 80000, aiMemo: '',
  partLicense: '著作権譲渡（独占）',
  partSupport: 'オンライン引き継ぎ面談あり（60分×1回）',
  corpPresetInterest: '',
  authMode: 'login', authRole: 'individual', authFoundingWish: true, passwordRecoveryMode: false,
  freeBannerDismissed: sessionStorage.getItem('relay_hide_free_banner') === '1',
  adminTab: 'dashboard', adminSearch: '', crmFilter: 'all',
  activeDealId: null, mobileDealView: 'list',
  drawerType: null, drawerId: null, editTarget: null, editAnnouncementTarget: null, pendingNdaId: null, legalKey: 'terms',
  user: null, profile: null, dbConnected: false,
  reports: [...SEED_REPORTS], assets: [...SEED_PARTS], ideas: [...SEED_IDEAS],
  announcements: [...DEFAULT_ANNOUNCEMENTS], adminAnnouncements: [],
  offers: [], sentOffersMap: {}, footprints: [],
  proposalsByOffer: {},
  unlockedSecrets: {}, localUnlockedNda: {},
  likeCounts: {}, myLikes: {}, questionsMap: {}, dealMessagesMap: {},
  reviewsByUser: {}, reviewsByOffer: {}, selectedRating: 5, viewedKeys: {},
  draftRestoredFor: '',
  siteSettings: {
    banner_enabled: false,
    banner_text: '',
    maintenance_mode: false,
    pro_remaining_slots: 63,
    show_samples: true,
    launch_date: '2026-12-20',
    free_until_date: '2027-06-20'
  },
  adminProfiles: [], adminInquiries: [], adminQuestions: [], adminReviews: [], adminFootprints: [], adminLogs: [],
  simPrice: 280000, busy: false
};

// =========================================================================
// 4-B. MEDIA & PDF UPLOAD HELPERS (Supabase Storage)
// =========================================================================
async function compressImageIfNeeded(file, maxWidth = 1280, quality = 0.82) {
  if (!file.type.startsWith('image/')) return file;
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxWidth / img.width);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        (blob) => {
          if (!blob) return resolve(file);
          const ext = file.type === 'image/png' ? 'png' : 'webp';
          resolve(new File([blob], file.name.replace(/\.[^.]+$/, `.${ext}`), { type: `image/${ext}` }));
        },
        file.type === 'image/png' ? 'image/png' : 'image/webp',
        quality
      );
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
    img.src = url;
  });
}

async function uploadToBucket(bucket, file, prefix = 'file') {
  if (!sb || !st.user || !file) return null;
  const safeName = `${Date.now()}_${prefix}_${Math.random().toString(36).slice(2, 7)}`;
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${st.user.id}/${safeName}.${ext}`;
  const uploadFile = file.type.startsWith('image/') ? await compressImageIfNeeded(file) : file;

  const { error } = await sb.storage.from(bucket).upload(path, uploadFile, {
    cacheControl: '3600',
    upsert: false
  });
  if (error) throw new Error(`アップロード失敗 (${file.name}): ${error.message}`);

  if (bucket === 'relay-public') {
    const { data } = sb.storage.from(bucket).getPublicUrl(path);
    return data?.publicUrl || null;
  }
  return path;
}

async function openPrivatePdf(path) {
  if (!sb || !path) return;
  const { data, error } = await sb.storage.from('relay-private').createSignedUrl(path, 180);
  if (error || !data?.signedUrl) {
    notify('PDFの閲覧権限がないか、リンク生成に失敗しました。');
    return;
  }
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
}

function renderUploadNoticeBox(type) {
  const privNote = type === 'report'
    ? '毎月の正確な売上・原価・固定費（月次PL）、取引先名、失敗の核心データPDF'
    : type === 'idea'
      ? '収益ロジック、技術構成図、独自ルートや試作コード、企業との見積書PDF'
      : '引き継ぎ手順書、限定資料など購入後にのみ渡したいPDF';
  return `
    <div class="p-3.5 r-card-sub border border-[#DCE2DE] rounded-[4px] space-y-2.5 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-1">
        <span class="font-bold text-[#101D2B]">ファイル添付のガイド（公開欄と非公開欄の使い分け）</span>
        <a href="guide.html#sec-files" target="_blank" rel="noopener noreferrer" class="text-[#1C8A68] font-semibold hover:underline">詳しい仕分け例を見る ↗</a>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div class="p-2.5 bg-white border border-[#1C8A68] rounded-[4px] space-y-1">
          <div class="font-bold text-[#1C8A68]">無料・公開欄に貼っていいもの</div>
          <p class="text-[#55626E] leading-relaxed">外観・UIスクショ（最大3枚・自動圧縮）、課題やコンセプトが分かる概要スライドPDF（5MB以下）。<br><strong class="text-[#101D2B]">※18歳未満の方は、学校名・制服・本名・住所・個人連絡先が写っていないか確認してください。</strong></p>
        </div>
        <div class="p-2.5 bg-white border border-[#A63A3A] rounded-[4px] space-y-1">
          <div class="font-bold text-[#A63A3A]">有料・NDA限定欄に貼るべきもの</div>
          <p class="text-[#55626E] leading-relaxed">${privNote}（10MB以下）。<br><strong class="text-[#101D2B]">※公開欄へは貼らないでください。</strong>こちらは条件を満たした会員・法人にのみ一時リンクで開示されます。</p>
        </div>
      </div>
    </div>`;
}

function renderPublicMediaBlock(item) {
  const imgs = (item?.mediaUrls || []).filter(u => /^https?:\/\//i.test(u));
  const pdf = item?.publicPdfUrl && /^https?:\/\//i.test(item.publicPdfUrl) ? item.publicPdfUrl : null;
  if (!imgs.length && !pdf) return '';
  return `
    <div class="space-y-2.5 pt-2">
      ${imgs.length ? `
        <div class="grid grid-cols-1 ${imgs.length > 1 ? 'sm:grid-cols-2' : ''} gap-2">
          ${imgs.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer" class="block overflow-hidden border border-[#DCE2DE] rounded-[4px] bg-[#F6F7F5]"><img src="${esc(u)}" alt="添付画像" loading="lazy" class="w-full h-44 object-cover hover:opacity-90 transition-opacity"/></a>`).join('')}
        </div>` : ''}
      ${pdf ? `<a href="${esc(pdf)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-2 r-btn-outline text-xs">公開資料PDFを開く ↗</a>` : ''}
    </div>`;
}

// =========================================================================
// 4. HELPERS, DRAFT AUTO-SAVE, ACTION BADGES & DEAL PROGRESS CALCULATOR
// =========================================================================
const esc = s => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const isAdmin = () => Boolean(st.user && String(st.user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase());
const todayIso = () => new Date().toISOString().slice(0, 10);

function isSystemFreePeriod() {
  const until = (st.siteSettings?.free_until_date || '').trim();
  if (!until) return false;
  return todayIso() <= until;
}

function dismissFreeBanner() {
  st.freeBannerDismissed = true;
  try { sessionStorage.setItem('relay_hide_free_banner', '1'); } catch (_) {}
  document.getElementById('free-period-banner')?.classList.add('hidden');
}

function togglePassVis(inputId, btnEl) {
  const inp = document.getElementById(inputId);
  if (!inp) return;
  const show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  if (btnEl) btnEl.textContent = show ? '隠す' : '表示';
}

function getReadAnnIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(READ_ANN_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.map(String) : [];
  } catch (_) { return []; }
}

function isAnnRead(id) { return getReadAnnIds().includes(String(id)); }

function unreadNewsCount() {
  const readSet = new Set(getReadAnnIds());
  return (st.announcements || []).filter(a => !readSet.has(String(a.id))).length;
}

function markAllNewsRead() {
  try {
    const merged = Array.from(new Set([...getReadAnnIds(), ...(st.announcements || []).map(a => String(a.id))]));
    localStorage.setItem(READ_ANN_STORAGE_KEY, JSON.stringify(merged));
  } catch (_) {}
}

const tier = () => (st.profile?.plan === 'pro' || st.profile?.plan === 'enterprise') ? 'pro' : (st.profile?.plan === 'standard' ? 'standard' : 'free');
const isProVerified = () => Boolean(st.profile?.is_verified_corp && (isSystemFreePeriod() || st.profile?.plan === 'pro' || st.profile?.plan === 'enterprise'));

const calcPartFee = p => Math.max(PART_MIN_FEE, Math.round(Number(p || 0) * 0.15));
const calcIdeaFee = p => Math.max(IDEA_MIN_FEE, Math.round(Number(p || 0) * 0.15));
const lkKey = (t, id) => `${t}:${id}`;
const isLiked = (t, id) => Boolean(st.myLikes[lkKey(t, id)]);

function findItemByKindAndId(kind, id) {
  const normKind = kind === 'part' ? 'asset' : kind;
  if (normKind === 'idea') return st.ideas.find(x => String(x.id) === String(id));
  if (normKind === 'asset') return st.assets.find(x => String(x.id) === String(id));
  return st.reports.find(x => String(x.id) === String(id));
}

function likeCnt(t, id, seedOff = 0) {
  const item = findItemByKindAndId(t, id);
  const offset = item?.isSeed ? (typeof item.seedLikes === 'number' ? item.seedLikes : seedOff) : 0;
  return (st.likeCounts[lkKey(t, id)] || 0) + offset;
}

// 解体パーツの定型取引条件（権利形態・引き継ぎ・削減目安・データ消去確認）を抽出
function extractAssetSpecs(items) {
  const specs = [];
  const rest = [];
  (Array.isArray(items) ? items : []).forEach(raw => {
    const s = String(raw || '').trim();
    const m = s.match(/^【(権利形態|引き継ぎ|削減目安|データ確認)】\s*(.+)$/);
    if (m) specs.push({ label: m[1], val: m[2] });
    else if (s) rest.push(s);
  });
  return { specs, rest };
}

// 18歳未満属性プルダウンと親権者同意チェックボックスの矛盾防止連動
function syncMinorByAttr() {
  const attrEl = document.getElementById('s-i-attr');
  const minorEl = document.getElementById('s-i-minor');
  const noteEl = document.getElementById('s-i-minor-note');
  if (!attrEl || !minorEl) return;
  const val = attrEl.value;
  if (val.includes('18歳未満')) {
    minorEl.checked = true;
    minorEl.disabled = true;
    if (noteEl) noteEl.textContent = '※「高校生（18歳未満）」選択時は親権者同意2段階ゲートが自動適用されます。';
  } else {
    minorEl.disabled = false;
    if (val === '大学生') minorEl.checked = false;
    if (noteEl) noteEl.textContent = '※高専1〜3年生など18歳未満の方はチェックを入れてください（オファー到着時に親権者同意ゲートを適用）。';
  }
}

function openCorpRequest(preset) {
  st.corpPresetInterest = preset || '';
  go('corporate');
  setTimeout(() => {
    const sel = document.getElementById('corp-interest-select');
    if (sel && st.corpPresetInterest) sel.value = st.corpPresetInterest;
    document.getElementById('corp-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 60);
}

const hasContactLeak = txt => /(@|line|ライン|0\d0-?\d{4}-?\d{4}|http|gmail|yahoo)/i.test(String(txt || ''));
const sampleBadge = item => item?.isSeed ? `<span class="px-1.5 py-0.5 r-badge-sample f-mono text-[9px] font-medium" title="架空の記入例・モデルケース">SAMPLE（架空の記入例）</span>` : '';
const normCrmStatus = s => (s === '未接触' ? '未対応' : s === '初回連絡' ? '初回連絡済み' : s === '返信あり' ? '商談中' : s === '契約検討' ? '提案済み' : (s || '未対応'));
const isOverdueLead = i => Boolean(i.next_followup_date && i.next_followup_date < todayIso() && !['契約成立','失注'].includes(normCrmStatus(i.sales_status)));

function visibleList(arr) { return st.siteSettings.show_samples === false ? arr.filter(x => !x.isSeed) : arr; }

function splitLiveAndSample(arr) {
  return {
    live: arr.filter(x => !x.isSeed),
    samples: arr.filter(x => Boolean(x.isSeed))
  };
}

// --- 出品フォーム 下書き自動保存機能 (localStorage) ---
const SUBMIT_FIELD_IDS = {
  idea: ['s-i-title','s-i-attr','s-i-scheme','s-i-minor','s-i-budget','s-i-pitch','s-i-core'],
  part: ['s-p-title','s-p-cat','s-p-price','s-p-license','s-p-support','s-p-saving','s-p-sum','s-p-items','s-p-clean'],
  report: ['s-r-title','s-r-ind','s-r-dur','s-r-loss','s-r-free','s-r-cause','s-r-lesson']
};

function saveSubmitDraft(type = st.submitType) {
  const ids = SUBMIT_FIELD_IDS[type];
  if (!ids) return;
  const fields = {};
  let hasContent = false;
  ids.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') fields[id] = el.checked;
    else {
      fields[id] = el.value;
      if (['s-i-title','s-i-pitch','s-i-core','s-p-title','s-p-sum','s-p-items','s-r-title','s-r-free','s-r-cause'].includes(id) && String(el.value || '').trim()) {
        hasContent = true;
      }
    }
  });
  try {
    const key = SUBMIT_DRAFT_KEY_PREFIX + type;
    if (!hasContent) {
      localStorage.removeItem(key);
      return;
    }
    const savedAt = new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    localStorage.setItem(key, JSON.stringify({ savedAt, fields }));
    const badge = document.getElementById('submit-draft-status');
    if (badge) badge.textContent = `下書き自動保存済（${savedAt}）`;
  } catch (_) {}
}

function getSubmitDraft(type = st.submitType) {
  try {
    const raw = localStorage.getItem(SUBMIT_DRAFT_KEY_PREFIX + type);
    return raw ? JSON.parse(raw) : null;
  } catch (_) { return null; }
}

function restoreSubmitDraft(type = st.submitType) {
  const draft = getSubmitDraft(type);
  if (!draft || !draft.fields) return false;
  Object.entries(draft.fields).forEach(([id, val]) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (el.type === 'checkbox') el.checked = Boolean(val);
    else el.value = String(val ?? '');
  });
  if (type === 'part' && draft.fields['s-p-price']) {
    st.submitPricePreview = Number(draft.fields['s-p-price']) || 80000;
    const feeEl = document.getElementById('live-part-fee');
    const netEl = document.getElementById('live-part-net');
    if (feeEl) feeEl.textContent = '¥' + calcPartFee(st.submitPricePreview).toLocaleString();
    if (netEl) netEl.textContent = '¥' + Math.max(0, st.submitPricePreview - calcPartFee(st.submitPricePreview)).toLocaleString();
  }
  if (type === 'idea') syncMinorByAttr();
  st.draftRestoredFor = `${type}:${draft.savedAt || ''}`;
  const badge = document.getElementById('submit-draft-status');
  if (badge) badge.textContent = `下書きを復元しました（${draft.savedAt || '保存済'}）`;
  return true;
}

function clearSubmitDraft(type = st.submitType, silent = false) {
  try { localStorage.removeItem(SUBMIT_DRAFT_KEY_PREFIX + type); } catch (_) {}
  st.draftRestoredFor = '';
  if (!silent) {
    renderMain();
    notify('入力中の下書きをクリアしました。');
  }
}

// --- 提案カードの合意検収日数（3〜60日）取得・整形（既存DB互換） ---
function getProposalInspectionDays(proposal) {
  if (proposal && Number(proposal.inspection_days) >= 3) {
    return Math.min(60, Math.max(3, Math.round(Number(proposal.inspection_days))));
  }
  const m = String(proposal?.license_terms || '').match(/【検収期間[：:](\d+)日間】/);
  if (m) return Math.min(60, Math.max(3, parseInt(m[1], 10) || 14));
  return 7;
}

function stripInspectionTag(licenseText) {
  return String(licenseText || '').replace(/^【検収期間[：:]\d+日間】\s*/, '').trim();
}

// --- 検収残り日数フォーマット ---
function formatRemainingInspection(dueIso) {
  if (!dueIso) return '';
  const diffMs = new Date(dueIso).getTime() - Date.now();
  if (diffMs <= 0) return '期限到達（自動送金実行可）';
  const days = Math.floor(diffMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diffMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days >= 1) return `残り ${days}日${hours}時間`;
  return `残り 約${Math.max(1, hours)}時間`;
}

// --- 5段階取引ステータス計算（取引ルーム上部固定バー用） ---
function getDealProgressInfo(offer, proposals = []) {
  const activeProps = (proposals || []).filter(p => p.status !== 'cancelled');
  const latest = activeProps[0] || null;

  if (!offer) return { step: 0, label: '交渉中', badgeClass: 'bg-[#F2F4F2] text-[#101D2B]', nextAction: '', remainingText: '' };

  if (offer.status === 'cancelled') {
    return { step: 0, label: 'キャンセル済', badgeClass: 'r-badge-sample', nextAction: 'この取引はキャンセルされました。', remainingText: '' };
  }
  if (offer.requires_parental_consent && offer.status === 'awaiting_parental_consent') {
    return { step: 1, label: '親権者同意確認待ち', badgeClass: 'bg-[#FDF7EC] text-[#8A5A14] border border-[#E5C896]', nextAction: '事務局で親権者同意書を確認後、交渉・条件提案が開放されます。', remainingText: '' };
  }
  if (offer.status === 'completed' || latest?.status === 'transferred') {
    return { step: 5, label: '取引完了・送金済', badgeClass: 'bg-[#1C8A68] text-white', nextAction: '検収と自動送金が完了しました。ぜひ相手への評価（★1〜5）を投稿してください。', remainingText: '' };
  }
  if (latest?.status === 'disputed') {
    return { step: 4, label: '異議申し立て中（送金停止）', badgeClass: 'bg-[#A63A3A] text-white', nextAction: '自動送金を一時停止中です。チャットまたは緊急サポート窓口で事務局と確認を進めています。', remainingText: '送金ロック中' };
  }
  if (latest?.status === 'delivered') {
    const rem = formatRemainingInspection(latest.inspection_due_at);
    return {
      step: 4,
      label: `検収中（${rem}）`,
      badgeClass: 'bg-[#1C8A68] text-white',
      nextAction: '買主様：引き渡し内容をチェックリストで確認し、問題なければ「検収OK」を押してください。',
      remainingText: rem
    };
  }
  if (latest?.status === 'paid') {
    return {
      step: 3,
      label: '決済済・納品待ち',
      badgeClass: 'bg-[#101D2B] text-white',
      nextAction: '出品者様：代金はStripeで保護済です。データ・資産を引き渡し後「正式な納品を報告する」を押してください。',
      remainingText: ''
    };
  }
  if (latest?.status === 'awaiting_bank_transfer') {
    return {
      step: 2,
      label: '銀行振込の着金待ち',
      badgeClass: 'r-badge-gold',
      nextAction: '買主様：発行された専用口座への振込着金を確認次第、自動で「納品待ち」に切り替わります。',
      remainingText: ''
    };
  }
  if (latest?.status === 'proposed') {
    return {
      step: 2,
      label: '提案中（決済待ち）',
      badgeClass: 'r-badge-gold',
      nextAction: '買主様：上部パネルの提案カード内容をご確認のうえ「合意してStripe決済へ進む」を押してください。',
      remainingText: ''
    };
  }
  return {
    step: 1,
    label: '交渉中',
    badgeClass: 'bg-[#EEF5F2] text-[#1C8A68] border border-[#CFE0D8]',
    nextAction: 'チャットで引き渡し内容・金額・権利条件をすり合わせ、出品者から「提案カード」を送信してください。',
    remainingText: ''
  };
}

// --- 要アクション通知バッジ集計 ---
function getActionBadgeCounts() {
  if (!st.user) return { total: 0, dealActions: 0, sellerKycNeeded: false, reasons: [] };
  const uid = st.user.id;
  let dealActions = 0;
  const reasons = [];

  (st.offers || []).forEach(o => {
    if (o.status === 'cancelled' || o.status === 'completed') return;
    const props = (st.proposalsByOffer[o.id] || []).filter(p => p.status !== 'cancelled');
    const latest = props[0] || null;
    const isBuyer = o.buyer_id === uid;
    const isSeller = o.seller_id === uid;

    if (latest?.status === 'proposed' && isBuyer) {
      dealActions++;
      reasons.push('承認・決済待ちの提案カード');
    } else if (latest?.status === 'paid' && isSeller) {
      dealActions++;
      reasons.push('入金済・納品待ちの取引');
    } else if (latest?.status === 'delivered' && isBuyer) {
      dealActions++;
      reasons.push('検収待ちの取引');
    } else if (latest?.status === 'disputed' && isAdmin()) {
      dealActions++;
      reasons.push('異議申し立て対応待ち');
    } else if (!latest && isSeller && o.status === 'pending_admin') {
      dealActions++;
      reasons.push('オファー受信（条件提案待ち）');
    }
  });

  const myListingsCount =
    st.ideas.filter(x => !x.isSeed && x.authorId === uid).length +
    st.assets.filter(x => !x.isSeed && x.authorId === uid).length;
  const sellerKycNeeded = Boolean(myListingsCount > 0 && st.profile && !st.profile.stripe_onboarding_complete);

  const uniqReasons = Array.from(new Set(reasons));
  return {
    total: dealActions,
    dealActions,
    sellerKycNeeded,
    reasons: uniqReasons
  };
}

async function trackViewCount(table, item) {
  if (!sb || !item || item.isSeed) return;
  const key = `${table}:${item.id}`;
  if (st.viewedKeys[key]) return;
  st.viewedKeys[key] = true;
  const nextViews = Number(item.views || 0) + 1;
  item.views = nextViews;
  try {
    const rpcName = table === 'reports' ? 'increment_report_view' : (table === 'assets' ? 'increment_asset_view' : 'increment_idea_view');
    const { error } = await sb.rpc(rpcName, { p_id: item.id });
    if (error) await sb.from(table).update({ view_count: nextViews }).eq('id', item.id);
  } catch (_) {}
}

function notify(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(window._tt);
  window._tt = setTimeout(() => el.classList.add('hidden'), 4400);
}

function copyShareUrl(hashPath) {
  const url = `${location.origin}${location.pathname}#${hashPath || st.sec}`;
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(url).then(() => notify(`URLをコピーしました：${url}`)).catch(() => notify(url));
  else notify(`共有URL：${url}`);
}

function fmtStatus(s) {
  return ({ awaiting_parental_consent: '親権者同意待ち', pending_admin: '進行中・チャット可', negotiating: '条件調整中', completed: '取引完了', cancelled: 'キャンセル' })[s] || s || '進行中';
}

function ratingBadge(uid) {
  if (!uid) return '';
  const arr = st.reviewsByUser[uid] || [];
  if (!arr.length) return '';
  const avg = arr.reduce((a, r) => a + Number(r.rating || 0), 0) / arr.length;
  return `<span class="px-1.5 py-0.5 bg-[#FDF7EC] border border-[#E5C896] text-[#8A5A14] f-mono text-[10px] rounded-[2px] font-semibold">★${avg.toFixed(1)}(${arr.length})</span>`;
}

function findOfferTitle(of) {
  if (!of) return '対象案件';
  const src = of.target_type === 'idea' ? st.ideas : st.assets;
  return src.find(x => String(x.id) === String(of.target_id))?.title || `案件 (${of.target_type || '-'})`;
}

async function logAdmin(action, targetInfo = '') {
  if (!sb || !isAdmin()) return;
  try { await sb.from('admin_audit_logs').insert({ admin_email: st.user.email, action, target_info: targetInfo }); } catch (_) {}
}

function downloadCsv(filename, headers, rows) {
  const csv = '\uFEFF' + [headers, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = filename; a.click();
  notify(`${filename} を出力しました。`);
}

function toggleMobDrawer(force) {
  const el = document.getElementById('mob-drawer');
  if (!el) return;
  const show = typeof force === 'boolean' ? force : el.classList.contains('hidden');
  el.classList.toggle('hidden', !show);
  el.classList.toggle('flex', show);
}

function scrollDealChatToBottom() {
  setTimeout(() => {
    const box = document.getElementById('deal-chat-scroll');
    if (box) box.scrollTop = box.scrollHeight;
  }, 40);
}
// =========================================================================
// 4-C. GEMINI AI LISTING COACH (Writing Assistant & Buyer-Side Pre-Check)
// =========================================================================
const AI_INTERVIEW_CONFIG = {
  idea: [
    {
      q: 'Q1. 誰のどんな「不便・もったいない」を見つけましたか？',
      hint: '実体験や現場で見聞きした具体的な困りごとを書くほど法人に伝わります（※本名や具体的な学校名は入力しないでください）。',
      ph: '例：地方高校の部活遠征では15人規模でも大型バス1台（日額15万円ほど）を借り切るしかなく、部費の負担が重くなっている。',
      chips: ['自分の実体験から発見', '現場への聞き取りで確認', '既存サービスが高額・不便', '地方ならではの課題']
    },
    {
      q: 'Q2. どうやって解決しますか？調べた数字や試作はありますか？',
      hint: '具体的な仕組みや試作コード、アンケート結果などは自動的に「電磁的NDA限定欄」へ振り分けられます。',
      ph: '例：大会日程PDFから同日・同方面の近隣校を抽出して空席を相乗りする配車スクリプトをPythonで試作。14校調査で遠征の38%が重複していた。',
      chips: ['試作コード・モックあり', 'アンケート・聞き取り調査あり', '原価・収益の試算あり', 'これから試作予定（構想段階）']
    },
    {
      q: 'Q3. 企業が組むメリットと、希望する条件（買取・共同開発）は？',
      hint: '企業がゼロから企画・調査する手間をどう省けるかと、希望する組み方（迷ったら「どちらも可」）を書きます。',
      ph: '例：旅行会社やバス手配システム会社と共同開発（開発支援30万円＋ロイヤリティ5%）、または企画・試作一式20万円での買取も可。',
      chips: ['買取・共同開発どちらも可', '共同開発スポンサー＋ロイヤリティ希望', '企画買取（15〜30万円目安）', '既存事業への組み込み提案']
    }
  ],
  part: [
    {
      q: 'Q1. どんな事業で作った、何の事業資産（パーツ）ですか？',
      hint: '機能概要、使用技術（React/Supabase等）、デザインデータ、レシピ・検証資料の種類を具体的に書きます。',
      ph: '例：個人サロン向けに開発したLINE予約＆写真カルテSaaSの本番ソースコード一式（TypeScript / React / Supabase / Stripe連携）。',
      chips: ['本番稼働ソースコード一式', '薬機法・法務チェック済LP', '独自レシピ・仕入先リスト', '広告ABテスト・顧客調査DB']
    },
    {
      q: 'Q2. 買い手企業は「いくらの開発費・何ヶ月の期間」を減らせますか？',
      hint: '過去の制作費よりも「買い手が今からゼロで作る負担をどれだけ減らせるか」「どこまでそのまま使えるか」が購入判断の決め手になります。',
      ph: '例：62店舗で18ヶ月稼働した基盤のため、初期開発約3ヶ月分を短縮可能。顧客データは完全消去済。美容ディーラーの既存店舗網への導入に最適。',
      chips: ['初期開発2〜3ヶ月分を短縮想定', '本番環境での稼働・検証実績あり', '個人情報・旧顧客データ完全消去済', '一部自社向けの差し替え改修は必要']
    },
    {
      q: 'Q3. 納品物の一覧・権利形態・引き継ぎ範囲と希望価格は？',
      hint: '最低出品価格は¥30,000です。著作権譲渡か利用許諾か、引き継ぎ面談の有無を明記すると確認の手間が減り成約しやすくなります。',
      ph: '例：全ソースコード（著作権譲渡）、DB定義書、構築手順書、オンライン引き継ぎ面談60分×1回つきで28万円希望。',
      chips: ['著作権譲渡（独占）', '非独占利用許諾（商用可）', '手順書ドキュメント同梱', '引き継ぎ面談60分つき']
    }
  ],
  report: [
    {
      q: 'Q1. どんな事業を運営し、どのくらいの期間・累積赤字で撤退しましたか？',
      hint: '業種、初期投資額、運営期間、最終的な純損失額の目安を書きます。',
      ph: '例：駅徒歩6分・16坪の自家焙煎カフェを初期投資1,780万円で開業し、14ヶ月で撤退。累積純損失は-1,620万円。',
      chips: ['飲食・実店舗ビジネス', 'D2C・ECサブスク', 'SaaS・アプリ開発', '初期投資・撤退期間の実数あり']
    },
    {
      q: 'Q2. 逆に「うまくいっていた数字・切り出して使える資産」は何でしたか？',
      hint: '「なぜ事業は終わったのか」と同時に「それでも何が通用したのか」を示すと、関連パーツの購入検討にもつながります。',
      ph: '例：直輸入生豆の原価率は24%と優秀で、豆購入者のリピート率は52%に達していた。焙煎プロファイルは別出品パーツとしても再利用可能。',
      chips: ['リピート率・継続率は高かった', '原価率・商品力は優秀だった', '切り出してパーツ出品も可能']
    },
    {
      q: 'Q3. 損益分岐に届かなかった「一番の致命傷（構造的な敗因）」は何ですか？',
      hint: 'この回答は「会員限定パート」に入ります。新規事業担当者が同じ失敗を避けられるよう、単価・固定費・CPAなどの構造を書きます。',
      ph: '例：奥4坪を焙煎機区画にしたため客席が14席に減り、満席でも月商上限190万円で損益分岐月商228万円に構造上届かなかった。',
      chips: ['固定費・家賃と売上上限のミスマッチ', '広告CPA高騰で運転資金枯渇', '低単価すぎて直販CACを回収不能']
    }
  ]
};

function getAiUi() {
  if (!st.aiUi) {
    st.aiUi = {
      tab: 'interview',
      stepByType: { idea: 0, part: 0, report: 0 },
      answersByType: { idea: ['', '', ''], part: ['', '', ''], report: ['', '', ''] },
      coachByType: { idea: null, part: null, report: null },
      sourceByType: { idea: '', part: '', report: '' },
      statusMsgByType: { idea: '', part: '', report: '' },
      errorMsgByType: { idea: '', part: '', report: '' },
      followupInputByType: { idea: '', part: '', report: '' },
      safetyHtml: ''
    };
  }
  return st.aiUi;
}

function aiSafeText(val) {
  if (val == null) return '';
  if (Array.isArray(val)) return val.map(aiSafeText).filter(Boolean).join('\n');
  if (typeof val === 'object') {
    return Object.entries(val).map(([k, v]) => `【${k}】\n${aiSafeText(v)}`).join('\n\n');
  }
  return String(val).trim();
}

function refreshAiHelperUI() {
  const mount = document.getElementById('ai-helper-mount');
  if (mount) mount.outerHTML = renderSubmitAIHelper();
}

function scrollToSubmitForm() {
  const targetId = st.submitType === 'idea' ? 's-i-title' : st.submitType === 'part' ? 's-p-title' : 's-r-title';
  document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function setAiHelperTab(tab) { getAiUi().tab = tab; refreshAiHelperUI(); }

function setAiInterviewStep(step) {
  const ui = getAiUi();
  ui.stepByType[st.submitType] = Math.max(0, Math.min(2, step));
  refreshAiHelperUI();
}

function onAiInterviewInput(step, val) {
  getAiUi().answersByType[st.submitType][step] = val;
}

function appendAiInterviewChip(step, chipIdx) {
  const ui = getAiUi();
  const t = st.submitType;
  const chip = AI_INTERVIEW_CONFIG[t]?.[step]?.chips?.[chipIdx];
  if (!chip) return;
  const cur = (ui.answersByType[t][step] || '').trim();
  ui.answersByType[t][step] = cur ? `${cur}\n・${chip}：` : `・${chip}：`;
  refreshAiHelperUI();
  const ta = document.getElementById(`ai-ans-${step}`);
  if (ta) { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); }
}

function fillAiSampleMemo() {
  const ui = getAiUi();
  const t = st.submitType;
  if (ui.tab === 'interview') {
    if (t === 'idea') {
      ui.answersByType.idea = [
        '地方高校の部活遠征では15人規模でも大型バス1台（日額15〜18万円）を借り切るしかなく部費が高騰している。',
        '県内14校を調べたところ同日・同方面の遠征が年間38%重なっていた。公開大会日程PDFから相乗り候補校を自動抽出するPythonスクリプトを試作済み。',
        '旅行業システム会社との共同開発（開発支援30万円＋ロイヤリティ5%）、または企画・試作コード一式20万円での買取も相談可。'
      ];
    } else if (t === 'part') {
      ui.answersByType.part = [
        '個人サロン向けに開発したLINE予約＆写真カルテSaaSの本番コード一式（TypeScript / React / Supabase / Stripe定期課金）。',
        '62店舗で18ヶ月実稼働した基盤のため、ゼロから作るより初期開発約3ヶ月分を短縮可能。個人情報・旧顧客データは完全消去済み。',
        '全ソースコード（著作権譲渡）、DB定義書、構築手順書、オンライン引き継ぎ面談60分×1回つきで28万円希望。'
      ];
    } else {
      ui.answersByType.report = [
        '駅徒歩6分・16坪の自家焙煎カフェを初期投資1,780万円で開業し、14ヶ月で撤退。累積純損失は-1,620万円。',
        '直輸入生豆の原価率は24%と優秀で、豆購入者のリピート率は52%に達していた。12種の焙煎プロファイルは高評価だった。',
        '奥4坪を焙煎機区画に割いた結果、客席が14席に減少。満席回転でも月商190万円が上限となり、損益分岐月商228万円に構造上届かなかった。'
      ];
    }
    ui.stepByType[t] = 2;
    refreshAiHelperUI();
    notify('3問すべてに例文を入力しました！「3問の回答から下書き＆プレチェック生成」を押して試せます。');
  } else {
    const samples = {
      idea: '地方の部活遠征で大型バスを15人で借り切るしかなく部費が高い。県内14校に聞いたら同じ日に同じ方面へ行く遠征が4割重なっていた。近隣校と空席・荷物枠を相乗りする配車ルート自動抽出スクリプトを試作済み。買取20万円か共同開発希望。',
      part: '個人サロン向けに開発したLINE予約＆カルテSaaSのReact/Supabase本番コード一式。62店舗で稼働実績あり、初期開発約3ヶ月分を短縮可能。顧客データは完全消去済み。著作権譲渡と60分の引き継ぎ面談つきで18万円で譲りたい。',
      report: '駅徒歩6分16坪で自家焙煎カフェを開業したが14ヶ月で撤退、累積赤字1620万円。豆のリピート率は52%と高かったが、焙煎機に4坪使って14席しか取れず月商上限が損益分岐228万円に届かなかった。'
    };
    st.aiMemo = samples[t] || samples.idea;
    refreshAiHelperUI();
    notify('例文メモを入力しました。「AIで下書き＆プレチェック生成」を押して試せます。');
  }
}

function scanListingSafety(silent = false) {
  const pub = st.submitType === 'idea'
    ? `${document.getElementById('s-i-title')?.value || ''}\n${document.getElementById('s-i-pitch')?.value || ''}`
    : st.submitType === 'part'
      ? `${document.getElementById('s-p-title')?.value || ''}\n${document.getElementById('s-p-sum')?.value || ''}\n${document.getElementById('s-p-items')?.value || ''}`
      : `${document.getElementById('s-r-title')?.value || ''}\n${document.getElementById('s-r-free')?.value || ''}`;
  const warns = [];
  if (hasContactLeak(pub) || /https?:\/\//i.test(pub)) {
    warns.push('公開欄にメールアドレス・電話番号・LINE・外部URLらしき記載があります（直接取引防止のため削除してください）。');
  }
  const specificSchoolRe = /(?!地方高校|全国高専)[一-龠ァ-ヶー]{2,}(高等学校|高校|中学校|中学|学園|大学附属)/;
  if (specificSchoolRe.test(pub) || /(本名|自宅住所|制服)/.test(pub)) {
    warns.push('具体的な学校名や個人特定につながる語が含まれている可能性があります（実名・学校名は非公開ルールです）。');
  }
  const ui = getAiUi();
  if (!pub.trim()) {
    ui.safetyHtml = '<div class="p-2.5 bg-white border border-[#DCE2DE] rounded-[4px] text-xs text-[#55626E]">フォーム入力後に押すと、公開欄に連絡先・学校名などが混ざっていないか自主点検できます。</div>';
  } else if (warns.length) {
    ui.safetyHtml = `<div class="p-3 bg-[#FDF7EC] border border-[#E5C896] rounded-[4px] text-xs text-[#8A5A14] space-y-1">${warns.map(w => `<div>⚠ ${esc(w)}</div>`).join('')}</div>`;
  } else {
    ui.safetyHtml = '<div class="p-2.5 bg-white border border-[#1C8A68] rounded-[4px] text-xs text-[#1C8A68] font-medium">✓ 公開欄に連絡先・外部URL・学校名らしき記載は見当たりません。</div>';
  }
  const box = document.getElementById('ai-safety-box');
  if (box) box.innerHTML = ui.safetyHtml;
  if (!silent && warns.length) notify('公開欄に確認が必要な表現が見つかりました。');
}

function collectCurrentFormAsMemo() {
  if (st.submitType === 'idea') {
    return [
      `企画タイトル: ${document.getElementById('s-i-title')?.value || ''}`,
      `希望形態: ${document.getElementById('s-i-scheme')?.value || ''} / 条件: ${document.getElementById('s-i-budget')?.value || ''}`,
      `公開概要:\n${document.getElementById('s-i-pitch')?.value || ''}`,
      `核心設計(NDA):\n${document.getElementById('s-i-core')?.value || ''}`
    ].join('\n\n').trim();
  }
  if (st.submitType === 'part') {
    return [
      `パーツ名: ${document.getElementById('s-p-title')?.value || ''}`,
      `カテゴリ: ${document.getElementById('s-p-cat')?.value || ''} / 譲渡価格: ${document.getElementById('s-p-price')?.value || ''}円`,
      `権利形態: ${document.getElementById('s-p-license')?.value || ''} / 引き継ぎ: ${document.getElementById('s-p-support')?.value || ''}`,
      `買い手の削減目安: ${document.getElementById('s-p-saving')?.value || ''}`,
      `概要:\n${document.getElementById('s-p-sum')?.value || ''}`,
      `同梱項目:\n${document.getElementById('s-p-items')?.value || ''}`
    ].join('\n\n').trim();
  }
  return [
    `タイトル: ${document.getElementById('s-r-title')?.value || ''}`,
    `業種: ${document.getElementById('s-r-ind')?.value || ''} / 期間: ${document.getElementById('s-r-dur')?.value || ''} / 損失: ${document.getElementById('s-r-loss')?.value || ''}`,
    `無料公開パート:\n${document.getElementById('s-r-free')?.value || ''}`,
    `致命傷の敗因分析:\n${document.getElementById('s-r-cause')?.value || ''}`,
    `再利用可能な知見: ${document.getElementById('s-r-lesson')?.value || ''}`
  ].join('\n\n').trim();
}

function buildOfflineFallbackDraft(rawText) {
  const lines = rawText.split(/[。\n]+/).map(s => s.trim()).filter(Boolean);
  const head = (lines[0] || rawText).slice(0, 58);
  const baseCoach = {
    readiness: 'あと少し追記で魅力アップ',
    good_point: '課題の背景と活用テーマが明確で、たたき台として良い構成です。',
    improvements: [
      '買い手企業が判断しやすいよう「削減できる期間・手間の目安」や「検証件数などの数字」を1〜2行足すと効果的です。',
      '【ここに追記】となっている箇所があれば、事実ベースで埋めてみてください。'
    ],
    followup_question: '買い手がゼロから開発・調査する場合と比べて、どのくらいの期間や手間を省けそうか1行で教えてください。',
    nda_leak_warning: ''
  };
  if (st.submitType === 'idea') {
    return {
      title: head, scheme: 'both', budget: '企画買取 ¥200,000 または 共同開発＋ロイヤリティ5%',
      pitch: `【誰のどんな課題か】\n${lines[0] || rawText}\n\n【現場で気づいた事実・着眼点】\n${lines[1] || '【ここに追記：実体験や聞き取りで分かった具体的な事実】'}`,
      core: `【NDA保護・具体的な仕組み／検証状況】\n${lines.slice(1).join('\n') || '【ここに追記：解決の具体的な仕組みや試作・調査の進捗】'}\n\n【企業に求める役割】\n${lines[2] || '【ここに追記：開発支援・販路連携など企業と組みたい内容】'}`,
      coach: baseCoach
    };
  }
  if (st.submitType === 'part') {
    return {
      title: head, cat: 'ソースコード', price: st.submitPricePreview || 80000,
      saving: '初期設計・試作期間を短縮想定（詳細は概要参照）',
      summary: `【資産の概要・稼働実績と買い手の転用メリット】\n${lines.join('。')}\n※個人情報・旧顧客データは完全消去済`,
      items: ['本番データ・ファイル一式', '設定・導入手順書ドキュメント'],
      coach: baseCoach
    };
  }
  return {
    title: `${head}——撤退の検死レポート`, ind: '飲食・実店舗', dur: '14ヶ月撤退', loss: '-¥3,000,000',
    free: `【立ち上げた事業の概要と経緯】\n${lines.slice(0, 2).join('。')}`,
    cause: `【損益分岐に届かなかった構造的要因】\n${lines.slice(1).join('。') || '【ここに追記：売上上限・固定費・CPAなど撤退の決定打となった数字】'}`,
    lesson: '初期の固定費と獲得単価を抑え、既存販路を持つ事業者が移植すれば再現の余地がある',
    coach: baseCoach
  };
}

function applyLocalRefineFallback(t, answerText) {
  const targetId = t === 'idea' ? 's-i-core' : t === 'part' ? 's-p-sum' : 's-r-cause';
  const el = document.getElementById(targetId);
  if (!el) return;
  if (/【ここに追記：[^】]*】/.test(el.value)) {
    el.value = el.value.replace(/【ここに追記：[^】]*】/, answerText);
  } else {
    el.value = `${el.value.trim()}\n\n【追記情報】\n${answerText}`.trim();
  }
  saveSubmitDraft(t);
}

async function extractInvokeErrorDetail(error, data) {
  if (data?.error) return String(data.error);
  if (!error) return '';
  try {
    if (error.context && typeof error.context.status === 'number') {
      const status = error.context.status;
      let bodyTxt = '';
      try {
        const j = await error.context.clone().json();
        bodyTxt = j?.error || j?.message || '';
      } catch (_) {
        try { bodyTxt = (await error.context.clone().text()).slice(0, 160); } catch (__) {}
      }
      if (status === 401) {
        return 'HTTP 401（認証設定）：Supabaseの Edge Functions → draft-listing → Settings で JWT検証をOFFにして保存してください。';
      }
      if (status === 404) {
        return 'HTTP 404：Edge Function 名が「draft-listing」になっているか、最新のモデル自動検出コードがデプロイされているか確認してください。';
      }
      return `HTTP ${status}: ${bodyTxt || error.message}`;
    }
  } catch (_) {}
  return String(error.message || error);
}

async function generateListingWithAI(mode = 'memo') {
  const ui = getAiUi();
  const t = st.submitType;
  const attrVal = document.getElementById('s-i-attr')?.value || '';
  const isMinor = Boolean(document.getElementById('s-i-minor')?.checked || attrVal.includes('18歳未満'));
  ui.errorMsgByType[t] = '';
  ui.statusMsgByType[t] = '';

  let payload = { type: t, mode, isMinor };
  let fallbackText = '';
  let refineAnswer = '';

  if (mode === 'interview') {
    const ans = ui.answersByType[t].map(a => (a || '').trim());
    if (!ans.some(Boolean)) {
      notify('まずはQ1〜Q3の質問に短く答えてみてください（右上の「例文を入れて試す」でも体験できます）。');
      document.getElementById(`ai-ans-${ui.stepByType[t]}`)?.focus();
      return;
    }
    payload.answers = AI_INTERVIEW_CONFIG[t].map((cfg, i) => `${cfg.q}\n回答: ${ans[i] || '（未記入）'}`);
    fallbackText = ans.filter(Boolean).join('\n');
  } else if (mode === 'refine') {
    refineAnswer = (document.getElementById('ai-followup-ans')?.value || ui.followupInputByType[t] || '').trim();
    ui.followupInputByType[t] = refineAnswer;
    if (!refineAnswer) {
      notify('深掘り質問への回答を1行入力してから押してください。');
      document.getElementById('ai-followup-ans')?.focus();
      return;
    }
    payload.currentDraft = collectCurrentFormAsMemo();
    payload.followupQuestion = ui.coachByType[t]?.followup_question || '';
    payload.followupAnswer = refineAnswer;
  } else if (mode === 'polish') {
    const curTitle = document.getElementById(t === 'idea' ? 's-i-title' : t === 'part' ? 's-p-title' : 's-r-title')?.value || '';
    const curBody = document.getElementById(t === 'idea' ? 's-i-pitch' : t === 'part' ? 's-p-sum' : 's-r-free')?.value || '';
    if (!curTitle.trim() && !curBody.trim()) {
      notify('フォームがまだ白紙です。上の3問インタビューまたは自由メモから下書きを作ってみてください。');
      return;
    }
    payload.currentDraft = collectCurrentFormAsMemo();
  } else {
    const memo = (document.getElementById('ai-memo-input')?.value || st.aiMemo || '').trim();
    st.aiMemo = memo;
    if (!memo) {
      notify('メモ欄に2〜3行入力してから押してください（「例文を入れて試す」も使えます）。');
      document.getElementById('ai-memo-input')?.focus();
      return;
    }
    payload.memo = memo;
    fallbackText = memo;
  }

  const btnId = mode === 'refine' ? 'ai-refine-btn' : mode === 'polish' ? 'ai-polish-btn' : 'ai-gen-btn';
  const btn = document.getElementById(btnId);
  const origText = btn?.textContent || '';
  if (btn) { btn.disabled = true; btn.textContent = 'AIが下書き＆買い手目線チェック中...'; }

  try {
    let draft = null;
    let usedGemini = false;

    if (sb) {
      const { data, error } = await sb.functions.invoke('draft-listing', { body: payload });
      if (error || data?.error) {
        ui.errorMsgByType[t] = await extractInvokeErrorDetail(error, data);
      } else if (data && typeof data === 'object') {
        draft = data;
        usedGemini = true;
      }
    }

    if (!draft) {
      if (mode === 'refine') {
        applyLocalRefineFallback(t, refineAnswer);
        ui.followupInputByType[t] = '';
        ui.statusMsgByType[t] = 'AI通信エラーのため、入力いただいた回答を下のフォームへ直接追記しました。';
        refreshAiHelperUI();
        notify('回答をフォームへ直接追記しました。');
        return;
      }
      if (mode === 'polish') {
        refreshAiHelperUI();
        notify('AI通信エラーが発生したため、現在のフォーム内容を保持しました。');
        return;
      }
      draft = buildOfflineFallbackDraft(fallbackText);
    }

    const setVal = (id, val) => {
      const el = document.getElementById(id);
      const txt = aiSafeText(val);
      if (el && txt !== '') el.value = txt;
    };

    if (t === 'idea') {
      setVal('s-i-title', draft.title);
      if (['both','codev','buyout'].includes(draft.scheme)) setVal('s-i-scheme', draft.scheme);
      setVal('s-i-budget', draft.budget);
      setVal('s-i-pitch', draft.pitch);
      setVal('s-i-core', draft.core);
      syncMinorByAttr();
    } else if (t === 'part') {
      setVal('s-p-title', draft.title);
      if (['ソースコード','レシピ・仕入先','調査DB・検証録','LP・デザイン'].includes(draft.cat)) setVal('s-p-cat', draft.cat);
      if (Number(draft.price) >= 30000) {
        st.submitPricePreview = Math.round(Number(draft.price) / 1000) * 1000;
        setVal('s-p-price', st.submitPricePreview);
        const feeEl = document.getElementById('live-part-fee');
        const netEl = document.getElementById('live-part-net');
        if (feeEl) feeEl.textContent = '¥' + calcPartFee(st.submitPricePreview).toLocaleString();
        if (netEl) netEl.textContent = '¥' + Math.max(0, st.submitPricePreview - calcPartFee(st.submitPricePreview)).toLocaleString();
      }
      if (draft.saving) setVal('s-p-saving', draft.saving);
      setVal('s-p-sum', draft.summary);
      setVal('s-p-items', draft.items);
    } else {
      setVal('s-r-title', draft.title);
      if (['飲食・実店舗','D2C・サブスク','SaaS・開発','その他'].includes(draft.ind)) setVal('s-r-ind', draft.ind);
      setVal('s-r-dur', draft.dur);
      setVal('s-r-loss', draft.loss);
      setVal('s-r-free', draft.free);
      setVal('s-r-cause', draft.cause);
      setVal('s-r-lesson', draft.lesson);
    }

    if (draft.coach && typeof draft.coach === 'object') {
      ui.coachByType[t] = draft.coach;
      ui.followupInputByType[t] = '';
    }
    ui.sourceByType[t] = usedGemini ? `AI PRE-CHECK (${draft._model || 'Gemini'})` : 'オフライン簡易テンプレ';
    ui.statusMsgByType[t] = usedGemini
      ? (mode === 'refine'
          ? '追加回答を下のフォームに反映し、買い手目線プレチェックを更新しました！'
          : 'AI出品コーチが下の出品フォームに下書きを入力しました！')
      : 'オフライン簡易テンプレで下書きを入力しました。';

    saveSubmitDraft(t);
    scanListingSafety(true);
    refreshAiHelperUI();
    notify(ui.statusMsgByType[t]);
  } catch (err) {
    ui.errorMsgByType[t] = String(err.message || err);
    refreshAiHelperUI();
    notify('AI下書きエラー: ' + (err.message || err));
  } finally {
    const currentBtn = document.getElementById(btnId);
    if (currentBtn) { currentBtn.disabled = false; currentBtn.textContent = origText; }
  }
}

function renderAiExaminerReport(coach, t) {
  const ui = getAiUi();
  const errTxt = ui.errorMsgByType[t];
  const statusTxt = ui.statusMsgByType[t];
  const srcLabel = ui.sourceByType[t] || 'AI PRE-CHECK';
  if (!coach && !errTxt) return '';

  const badgeStyle = coach?.readiness === 'もうすぐ公開OK'
    ? 'bg-[#1C8A68] text-white'
    : coach?.readiness === '核心情報の追記が必要'
      ? 'bg-[#A63A3A] text-white'
      : 'bg-[#FDF7EC] text-[#8A5A14] border border-[#E5C896]';
  const imps = Array.isArray(coach?.improvements) ? coach.improvements : [];

  return `
    <div class="mt-3 p-4 bg-white border-2 border-[#101D2B] rounded-[6px] space-y-3 text-xs">
      ${statusTxt ? `
        <div class="p-2.5 bg-[#EEF5F2] border border-[#1C8A68] rounded-[4px] flex flex-wrap items-center justify-between gap-2 text-[#0E241E]">
          <span class="font-semibold">✓ ${esc(statusTxt)}</span>
          <button type="button" onclick="scrollToSubmitForm()" class="px-2.5 py-1 bg-[#1C8A68] text-white rounded-[3px] font-semibold shrink-0">下のフォームを確認 ↓</button>
        </div>` : ''}

      ${errTxt ? `
        <div class="p-3 bg-[#A63A3A]/10 border border-[#A63A3A] rounded-[4px] text-[#A63A3A] space-y-1">
          <div class="font-bold">⚠ AIサーバー通信診断：</div>
          <div class="break-words">${esc(errTxt)}</div>
        </div>` : ''}

      ${coach ? `
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#DCE2DE]">
          <div class="flex items-center gap-2">
            <span class="px-1.5 py-0.5 bg-[#F2F4F2] border border-[#DCE2DE] f-mono text-[10px] font-bold text-[#101D2B] rounded-[2px]">${esc(srcLabel)}</span>
            <span class="font-bold text-sm text-[#101D2B]">買い手目線の記載プレチェック（自動補助）</span>
          </div>
          <span class="px-2.5 py-0.5 rounded-[3px] font-bold text-[11px] ${badgeStyle}">${esc(coach.readiness || 'チェック完了')}</span>
        </div>

        ${coach.nda_leak_warning ? `
          <div class="p-2.5 bg-[#FDF7EC] border border-[#E5C896] rounded-[4px] text-[#8A5A14] font-medium">
            🛡 ${esc(coach.nda_leak_warning)}
          </div>` : ''}

        ${coach.good_point ? `
          <div class="p-2.5 bg-[#EEF5F2] border border-[#CFE0D8] rounded-[4px] text-[#0E241E]">
            <strong class="text-[#1C8A68]">★ 買い手企業に伝わる強み：</strong>${esc(coach.good_point)}
          </div>` : ''}

        ${imps.length ? `
          <div class="space-y-1">
            <div class="font-bold text-[#101D2B]">購入・オファー判断を助ける追記ポイント：</div>
            <ul class="space-y-1 text-[#33403C] pl-1">
              ${imps.map(item => `<li>・${esc(aiSafeText(item))}</li>`).join('')}
            </ul>
          </div>` : ''}

        ${coach.followup_question ? `
          <div class="p-3 bg-[#F6F7F5] border border-[#DCE2DE] rounded-[5px] space-y-2">
            <div class="font-bold text-[#101D2B]">💬 AIからの深掘り質問（1行答えるだけで下のフォームを強化できます）</div>
            <p class="text-[#222C35] leading-relaxed">${esc(coach.followup_question)}</p>
            <div class="flex flex-col sm:flex-row gap-2">
              <input id="ai-followup-ans" value="${esc(ui.followupInputByType[t] || '')}" oninput="getAiUi().followupInputByType[st.submitType]=this.value" placeholder="例：ゼロから外注すると約150万円・3ヶ月かかる予約管理部分をそのまま使えます" class="flex-1 px-3 py-2 r-input bg-white text-xs"/>
              <button id="ai-refine-btn" type="button" onclick="generateListingWithAI('refine')" class="px-3.5 py-2 r-btn-primary text-xs font-semibold shrink-0">回答を反映して強化 →</button>
            </div>
          </div>` : ''}
      ` : ''}
    </div>`;
}

function renderSubmitAIHelper() {
  const ui = getAiUi();
  const t = st.submitType;
  const step = ui.stepByType[t] || 0;
  const qs = AI_INTERVIEW_CONFIG[t] || AI_INTERVIEW_CONFIG.idea;
  const curQ = qs[step];
  const ansArr = ui.answersByType[t];
  const filledCnt = ansArr.filter(a => (a || '').trim().length > 0).length;
  const memoPh = t === 'idea'
    ? '例：部活遠征で大型バスを少人数で借り切るしかなく部費が高い。近隣14校を調べたら同日・同方面の遠征が38%重なっていた。空席を相乗りする配車スクリプトを試作済。買取20万か共同開発希望。'
    : t === 'part'
      ? '例：サロン向けに作ったLINE予約＆カルテSaaS（React/Supabase）。62店舗で実稼働、初期開発3ヶ月分を短縮可能。個人情報は消去済。著作権譲渡と面談60分つきで18万円希望。'
      : '例：16坪の自家焙煎カフェを14ヶ月で撤退、赤字1620万円。豆リピート率は52%あったが、焙煎区画に4坪割いて14席しか取れず損益分岐に届かなかった。';

  return `
    <div id="ai-helper-mount" class="p-4 sm:p-5 rounded-[6px] bg-[#EEF5F2] border border-[#1C8A68] space-y-3 text-xs">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="px-2 py-0.5 bg-[#1C8A68] text-white f-mono text-[10px] font-semibold rounded-[2px]">AI WRITING ASSIST</span>
          <span class="font-bold text-sm text-[#0E241E]">AI出品コーチ（文章作成支援・買い手目線プレチェック）</span>
        </div>
        <button type="button" onclick="fillAiSampleMemo()" class="text-[#1C8A68] font-semibold hover:underline">例文を入れて試す</button>
      </div>

      <p class="text-[11px] text-[#33403C] bg-white/85 border border-[#CFE0D8] rounded-[4px] px-3 py-2 leading-relaxed">
        ※本機能は文章整理の自動補助であり、事務局による正式な法人審査・法務監査とは異なります。生成ボタンを押した際のみ入力テキストが外部AI（Google Gemini API）へ送信されますので、<strong>本名・具体的な学校名・連絡先・秘密キー等は入力しないでください</strong>（<button type="button" onclick="openLegal('privacy')" class="underline text-[#1C8A68]">AI送信範囲規定</button>）。
      </p>

      <div class="grid grid-cols-2 gap-1.5 p-1 bg-white/80 border border-[#CFE0D8] rounded-[5px]">
        <button type="button" onclick="setAiHelperTab('interview')" class="py-2 px-2.5 rounded-[4px] font-semibold transition-colors ${ui.tab==='interview'?'bg-[#1C8A68] text-white':'text-[#33403C] hover:bg-[#F6F7F5]'}">対話インタビュー（3問・おすすめ）</button>
        <button type="button" onclick="setAiHelperTab('memo')" class="py-2 px-2.5 rounded-[4px] font-semibold transition-colors ${ui.tab==='memo'?'bg-[#101D2B] text-white':'text-[#33403C] hover:bg-[#F6F7F5]'}">自由メモから一括作成</button>
      </div>

      ${ui.tab === 'interview' ? `
        <div class="bg-white border border-[#CFE0D8] rounded-[5px] p-3.5 sm:p-4 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              ${[0,1,2].map(idx => {
                const done = (ansArr[idx] || '').trim().length > 0;
                const active = idx === step;
                return `<button type="button" onclick="setAiInterviewStep(${idx})" class="px-2.5 py-1 rounded-[3px] f-mono text-[11px] font-semibold transition-colors ${active ? 'bg-[#101D2B] text-white' : done ? 'bg-[#EEF5F2] text-[#1C8A68] border border-[#1C8A68]' : 'bg-[#F6F7F5] text-[#55626E] border border-[#DCE2DE]'}">STEP ${idx+1}${done?' ✓':''}</button>`;
              }).join('')}
            </div>
            <span class="f-mono text-[11px] text-[#55626E]">回答済 ${filledCnt}/3</span>
          </div>

          <div class="space-y-1">
            <div class="font-bold text-sm text-[#101D2B]">${esc(curQ.q)}</div>
            <p class="text-[11px] text-[#55626E] leading-relaxed">${esc(curQ.hint)}</p>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${curQ.chips.map((c, cIdx) => `<button type="button" onclick="appendAiInterviewChip(${step},${cIdx})" class="px-2 py-1 bg-[#F6F7F5] hover:bg-[#EEF5F2] border border-[#DCE2DE] hover:border-[#1C8A68] rounded-[3px] text-[11px] text-[#222C35] transition-colors">＋ ${esc(c)}</button>`).join('')}
          </div>

          <textarea id="ai-ans-${step}" rows="3" oninput="onAiInterviewInput(${step}, this.value)" placeholder="${esc(curQ.ph)}" class="w-full px-3 py-2.5 r-input bg-white text-sm">${esc(ansArr[step] || '')}</textarea>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="flex gap-1.5">
              ${step > 0 ? `<button type="button" onclick="setAiInterviewStep(${step-1})" class="px-3 py-2 r-btn-outline text-xs">← 前の質問</button>` : ''}
              ${step < 2 ? `<button type="button" onclick="setAiInterviewStep(${step+1})" class="px-3.5 py-2 r-btn-navy text-xs">次の質問へ（${step+2}/3） →</button>` : ''}
            </div>
            <button id="ai-gen-btn" type="button" onclick="generateListingWithAI('interview')" class="px-4 py-2.5 r-btn-primary text-xs font-semibold">3問の回答から下書き＆プレチェック生成</button>
          </div>
        </div>
      ` : `
        <div class="space-y-2.5">
          <p class="text-[#33403C] leading-relaxed">ラフなメモを貼るだけで、AIが<strong>「無料公開パート」</strong>と<strong>「NDA・会員限定パート」</strong>を仕分け、買い手企業が判断しやすい構成へ整えます。</p>
          <textarea id="ai-memo-input" rows="3" oninput="st.aiMemo=this.value" placeholder="${memoPh}" class="w-full px-3 py-2.5 r-input bg-white text-sm">${esc(st.aiMemo)}</textarea>
          <div class="flex flex-wrap items-center gap-2">
            <button id="ai-gen-btn" type="button" onclick="generateListingWithAI('memo')" class="px-4 py-2.5 r-btn-primary text-xs font-semibold">AIで下書き＆プレチェック生成</button>
            <button id="ai-polish-btn" type="button" onclick="generateListingWithAI('polish')" class="px-3.5 py-2.5 r-btn-navy text-xs">下のフォーム文章をAIで整える</button>
          </div>
        </div>
      `}

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button type="button" onclick="scanListingSafety()" class="px-3 py-1.5 r-btn-outline text-[11px]">公開欄のNG・連絡先チェック</button>
        <span class="text-[11px] text-[#55626E]">※AI実行時も選択済みの画像・PDF添付は消えません</span>
      </div>

      <div id="ai-safety-box">${ui.safetyHtml || ''}</div>
      ${renderAiExaminerReport(ui.coachByType[t], t)}
    </div>`;
}

// =========================================================================
// 5. DATA LOADING & HASH ROUTING
// =========================================================================
const VALID_SECS = ['home','howto','overview','news','corporate','partner','reports','market','ideas','deals','seller','submit','pricing','mypage','admin'];

function syncFromHash() {
  const raw = (location.hash || '').replace(/^#/, '');
  const [sec, sub] = raw.split('/');
  if (VALID_SECS.includes(sec)) {
    st.sec = sec;
    st.rId = (sec === 'reports' && sub) ? sub : null;
    if (sec === 'deals' && sub) { st.activeDealId = sub; st.mobileDealView = 'chat'; }
    if (sec === 'submit' && ['idea','part','report'].includes(sub)) { st.submitType = sub; }
    if (sec === 'news') markAllNewsRead();
  }
}

window.addEventListener('hashchange', async () => {
  syncFromHash();
  if (st.sec === 'reports' && st.rId) {
    const repObj = st.reports.find(x => String(x.id) === String(st.rId));
    await Promise.all([loadQuestions('report', st.rId), trackViewCount('reports', repObj)]);
  }
  if (st.sec === 'deals' && st.activeDealId) {
    await Promise.all([loadDealMsgs(st.activeDealId), typeof loadProposalsForActiveDeal === 'function' ? loadProposalsForActiveDeal() : Promise.resolve()]);
  }
  if (st.sec === 'admin' && isAdmin()) await loadAdminData();
  renderAll();
});

async function initApp() {
  syncFromHash();
  if (!sb) { renderAll(); return; }
  try {
    const { data: { session } } = await sb.auth.getSession();
    st.user = session?.user || null;
    if (st.user) await loadUserBundle();
  } catch (_) {}

  sb.auth.onAuthStateChange(async (ev, session) => {
    st.user = session?.user || null;
    if (ev === 'PASSWORD_RECOVERY') {
      st.passwordRecoveryMode = true;
      st.sec = 'mypage';
      notify('新しいパスワードを入力して更新してください。');
    }
    if (st.user) await loadUserBundle();
    else { st.profile = null; st.offers = []; st.proposalsByOffer = {}; st.footprints = []; st.sentOffersMap = {}; st.myLikes = {}; st.unlockedSecrets = {}; }
    await loadPublicData();
    renderAll();
  });

  await loadPublicData();
  if (st.sec === 'news') markAllNewsRead();
  if (st.sec === 'reports' && st.rId) {
    const repObj = st.reports.find(x => String(x.id) === String(st.rId));
    await Promise.all([loadQuestions('report', st.rId), trackViewCount('reports', repObj)]);
  }
  if (st.sec === 'deals' && st.activeDealId) {
    await Promise.all([loadDealMsgs(st.activeDealId), typeof loadProposalsForActiveDeal === 'function' ? loadProposalsForActiveDeal() : Promise.resolve()]);
  }
  // Stripeリダイレクト戻り時の自動同期＆通知
  const qs = new URLSearchParams(location.search);
  if (st.user && (qs.get('connect') === 'return' || qs.get('stripe_return') === '1')) {
    if (typeof syncStripeConnectStatus === 'function') await syncStripeConnectStatus(false);
  }
  if (qs.get('checkout') === 'success' || qs.get('paid') === '1') {
    notify('決済手続きを受け付けました！ステータス反映まで数秒かかる場合があります。');
  }
  renderAll();
}

async function loadUserBundle() {
  if (!sb || !st.user) return;
  const { data: prof } = await sb.from('profiles').select('*').eq('id', st.user.id).single();
  if (prof) st.profile = prof;

  let oq = sb.from('offers').select('*').order('created_at', { ascending: false }).limit(80);
  if (!isAdmin()) oq = oq.or(`seller_id.eq.${st.user.id},buyer_id.eq.${st.user.id}`);
  const [oRes, fRes] = await Promise.all([
    oq,
    sb.from('nda_footprints').select('*').eq('idea_author_id', st.user.id).order('agreed_at', { ascending: false }).limit(50)
  ]);
  if (!oRes.error && Array.isArray(oRes.data)) {
    st.offers = oRes.data;
    st.sentOffersMap = {};
    oRes.data.forEach(o => { if (o.buyer_id === st.user.id) st.sentOffersMap[o.target_id] = o.offer_scheme; });
    if (!st.activeDealId && st.offers.length) st.activeDealId = st.offers[0].id;

    // 進行中取引の提案カードを一括読込（要アクション通知バッジ＆一覧ステータス用）
    if (oRes.data.length) {
      const offerIds = oRes.data.map(o => o.id);
      const { data: allProps } = await sb
        .from('deal_proposals')
        .select('*')
        .in('offer_id', offerIds)
        .order('created_at', { ascending: false });
      if (Array.isArray(allProps)) {
        const grouped = {};
        offerIds.forEach(id => { grouped[id] = []; });
        allProps.forEach(p => { (grouped[p.offer_id] = grouped[p.offer_id] || []).push(p); });
        st.proposalsByOffer = grouped;
      }
    }
  }
  if (!fRes.error && Array.isArray(fRes.data)) st.footprints = fRes.data;
  if (isAdmin()) await loadAdminData();
}

async function loadPublicData() {
  if (!sb) return;
  try {
    const [rRes, aRes, iRes, lRes, revRes, setRes, annRes] = await Promise.all([
      sb.from('reports').select('*').order('created_at', { ascending: false }),
      sb.from('assets').select('*').order('created_at', { ascending: false }),
      sb.from('ideas').select('*').order('created_at', { ascending: false }),
      sb.from('likes').select('id,target_type,target_id,user_id'),
      sb.from('user_reviews').select('*').order('created_at', { ascending: false }).limit(200),
      sb.from('site_settings').select('*').eq('id', 'default').maybeSingle(),
      sb.from('announcements').select('*').eq('is_published', true).order('is_pinned', { ascending: false }).order('published_date', { ascending: false }).order('created_at', { ascending: false }).limit(30)
    ]);

    if (setRes?.data) st.siteSettings = { ...st.siteSettings, ...setRes.data };
    if (!annRes?.error && Array.isArray(annRes?.data) && annRes.data.length) {
      st.announcements = annRes.data;
    } else if (!annRes?.error && Array.isArray(annRes?.data) && annRes.data.length === 0) {
      st.announcements = [];
    }
    if (st.sec === 'news') markAllNewsRead();

    st.dbConnected = !(rRes.error || aRes.error || iRes.error);

    if (st.dbConnected) {
      const dbRep = (rRes.data || []).map((row, i) => ({
        mediaUrls: Array.isArray(row.media_urls) ? row.media_urls : [], publicPdfUrl: row.public_pdf_url || null,
        id: row.id, code: `DB-R${String(i+1).padStart(2,'0')}`, cat: row.industry || '事業検死',
        term: row.duration_text || '撤退記録', inv: '公開準拠', loss: row.loss_amount_text || '-¥0',
        views: row.view_count || 0, isSeed: false, authorId: row.author_id, isPublished: row.is_published !== false,
        title: row.title, lead: (row.free_summary || '').slice(0, 90), freeBody: row.free_summary || '', proAnalysis: null, pl: []
      }));
      if (tier() !== 'free' || st.user) {
        const { data: secRows } = await sb.from('report_secrets').select('*');
        (secRows || []).forEach(s => {
          const rep = dbRep.find(x => x.id === s.report_id);
          if (rep) {
            rep.proAnalysis = `${s.fatal_cause_detail}\n\n【再利用可能知見】${s.reusable_lesson}`;
            rep.pl = Array.isArray(s.pl_data_json) ? s.pl_data_json : [];
            rep.privatePdfPath = s.private_pdf_path || null;
          }
        });
      }
      const dbAssets = (aRes.data || []).map((row, i) => ({
        mediaUrls: Array.isArray(row.media_urls) ? row.media_urls : [], publicPdfUrl: row.public_pdf_url || null,
        id: row.id, code: `DB-M${String(i+101).padStart(3,'0')}`, cat: row.category || '事業資産',
        price: row.price_yen || 30000, views: row.view_count || 0, isSeed: false, authorId: row.author_id,
        title: row.title, summary: row.summary || '', items: Array.isArray(row.included_items) ? row.included_items : [row.summary || '']
      }));
      const dbIdeas = (iRes.data || []).map((row, i) => ({
        mediaUrls: Array.isArray(row.media_urls) ? row.media_urls : [], publicPdfUrl: row.public_pdf_url || null,
        id: row.id, code: `DB-N${String(i+101).padStart(3,'0')}`, seg: row.author_attribute || '個人・学生',
        creator: row.author_attribute || '個人・学生', isMinor: Boolean(row.is_minor_project),
        askType: row.preferred_scheme || 'both', price: 250000, terms: row.budget_scale_text || '条件協議',
        views: row.view_count || 0, corps: row.nda_unlock_count || 0, isSeed: false, authorId: row.author_id,
        title: row.title, problem: row.public_pitch || '', core: null
      }));
      st.reports = [...dbRep, ...SEED_REPORTS];
      st.assets = [...dbAssets, ...SEED_PARTS];
      st.ideas = [...dbIdeas, ...SEED_IDEAS];
    }

    if (!lRes.error && Array.isArray(lRes.data)) {
      const c = {}, m = {};
      lRes.data.forEach(r => { const k = lkKey(r.target_type, r.target_id); c[k] = (c[k] || 0) + 1; if (st.user && r.user_id === st.user.id) m[k] = r.id; });
      st.likeCounts = c; st.myLikes = m;
    }
    if (!revRes.error && Array.isArray(revRes.data)) {
      const byU = {}, byO = {};
      revRes.data.forEach(r => { (byU[r.reviewee_id] = byU[r.reviewee_id] || []).push(r); if (st.user && r.reviewer_id === st.user.id) byO[r.offer_id] = r; });
      st.reviewsByUser = byU; st.reviewsByOffer = byO;
    }
    const dbStatus = document.getElementById('db-status-text');
    if (dbStatus) {
      dbStatus.textContent = st.dbConnected
        ? `SUPABASE LIVE · 実案件(レポート${(rRes.data||[]).length} / 資産パーツ${(aRes.data||[]).length} / 共創企画${(iRes.data||[]).length})`
        : 'オフライン / 記入例表示中';
    }
  } catch (_) {}
}

async function loadAdminData() {
  if (!sb || !isAdmin()) return;
  const [pRes, inqRes, qRes, rvRes, fpRes, lgRes, annRes] = await Promise.all([
    sb.from('profiles').select('*').order('created_at', { ascending: false }).limit(200),
    sb.from('corporate_inquiries').select('*').order('created_at', { ascending: false }).limit(200),
    sb.from('listing_questions').select('*').order('created_at', { ascending: false }).limit(100),
    sb.from('user_reviews').select('*').order('created_at', { ascending: false }).limit(100),
    sb.from('nda_footprints').select('*').order('agreed_at', { ascending: false }).limit(100),
    sb.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(50),
    sb.from('announcements').select('*').order('is_pinned', { ascending: false }).order('published_date', { ascending: false }).order('created_at', { ascending: false }).limit(100)
  ]);
  if (!pRes.error) st.adminProfiles = pRes.data || [];
  if (!inqRes.error) st.adminInquiries = inqRes.data || [];
  if (!qRes.error) st.adminQuestions = qRes.data || [];
  if (!rvRes.error) st.adminReviews = rvRes.data || [];
  if (!fpRes.error) st.adminFootprints = fpRes.data || [];
  if (!lgRes.error) st.adminLogs = lgRes.data || [];
  if (!annRes.error) st.adminAnnouncements = annRes.data || [];
}

async function loadQuestions(t, id) {
  if (!sb) return;
  const { data } = await sb.from('listing_questions').select('*').eq('target_type', t).eq('target_id', String(id)).order('created_at', { ascending: true });
  if (Array.isArray(data)) st.questionsMap[lkKey(t, id)] = data;
}

async function loadDealMsgs(offerId) {
  if (!sb || !st.user || !offerId) return;
  const { data } = await sb.from('offer_messages').select('*').eq('offer_id', offerId).order('created_at', { ascending: true });
  if (Array.isArray(data)) st.dealMessagesMap[offerId] = data;
}
// =========================================================================
// 6. CORPORATE INQUIRY (BUYER SEARCH / THEME CALL / FOUNDING), CRM & RPC
// =========================================================================
async function submitCorporateInquiry(e, type) {
  e.preventDefault();
  if (st.busy || !sb) return;
  const f = e.target;
  if (f.website_hp && f.website_hp.value.trim() !== '') {
    f.reset(); notify('送信を受け付けました。'); return;
  }
  const lastTs = Number(localStorage.getItem('relay_last_inq_ts') || 0);
  if (Date.now() - lastTs < 60000) {
    notify('短時間での連続送信はできません。1分ほど待ってから再度お試しください。');
    return;
  }

  const utm = new URLSearchParams(location.search).get('utm_source');
  const source = utm || (type === 'founding_partner' ? 'partner_page' : 'corporate_page');
  const interestVal = (f.interest?.value || 'Pro創設パートナー（月額¥9,800）').trim();
  const estYen = interestVal.includes('課題テーマ公募') ? 300000
    : interestVal.includes('探索リクエスト') ? 200000
    : interestVal.includes('Enterprise') ? 49800
    : 9800;

  const row = {
    inquiry_type: type || 'corporate',
    lead_source: source,
    company_name: f.company_name.value.trim(),
    corporate_number: (f.corporate_number?.value || '').trim(),
    contact_name: f.contact_name.value.trim(),
    department: (f.department?.value || '').trim(),
    email: f.email.value.trim(),
    phone: (f.phone?.value || '').trim(),
    interest: interestVal,
    message: (f.message?.value || '').trim(),
    sales_status: '未対応',
    proposed_plan: type === 'founding_partner' ? 'Pro創設（¥9,800）' : interestVal.slice(0, 60),
    expected_amount_yen: estYen
  };
  st.busy = true; renderMain();
  try {
    const { error } = await sb.from('corporate_inquiries').insert(row);
    if (error) throw error;
    localStorage.setItem('relay_last_inq_ts', String(Date.now()));
    st.corpPresetInterest = '';
    f.reset();
    notify('お問い合わせ・リクエストを受け付けました。マイスト株式会社 RELAY運営事務局（relay.mystj@gmail.com）より2営業日以内にご連絡いたします。');
  } catch (err) {
    notify('送信エラー: ' + (err.message || err));
  } finally {
    st.busy = false; renderMain();
  }
}

async function adminAddLead(e) {
  e.preventDefault();
  if (!sb || !isAdmin()) return;
  const f = e.target;
  const { error } = await sb.from('corporate_inquiries').insert({
    inquiry_type: 'manual_sales',
    lead_source: f.lead_source.value.trim() || 'manual',
    company_name: f.company_name.value.trim(),
    contact_name: f.contact_name.value.trim() || 'ご担当者様',
    email: f.email.value.trim() || '-',
    sales_status: f.sales_status.value,
    proposed_plan: f.proposed_plan.value,
    expected_amount_yen: parseInt(f.expected_amount_yen.value, 10) || 9800,
    next_followup_date: f.next_followup_date.value || '',
    sales_memo: f.sales_memo.value.trim()
  });
  if (error) { notify('登録エラー: ' + error.message); return; }
  await logAdmin('営業先手動登録', f.company_name.value.trim());
  f.reset(); await loadAdminData(); notify('営業先企業をCRMへ追加しました。'); renderMain();
}

async function adminUpdateLead(id) {
  if (!sb || !isAdmin()) return;
  const patch = {
    sales_status: document.getElementById(`crm-st-${id}`).value,
    proposed_plan: document.getElementById(`crm-pl-${id}`).value,
    expected_amount_yen: parseInt(document.getElementById(`crm-am-${id}`).value, 10) || 0,
    next_followup_date: document.getElementById(`crm-dt-${id}`).value || '',
    sales_memo: document.getElementById(`crm-mm-${id}`).value.trim(),
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from('corporate_inquiries').update(patch).eq('id', id);
  if (error) { notify('更新エラー: ' + error.message); return; }
  await logAdmin('CRM更新', `${id.slice(0,8)} → ${patch.sales_status}`);
  await loadAdminData(); notify('営業ステータス・メモを保存しました。'); renderMain();
}

async function adminGrantFounding(uid, label) {
  if (!sb || !isAdmin()) return;
  const { data, error } = await sb.rpc('claim_founding_partner_slot', { p_user_id: uid });
  if (error) { notify('創設枠確定エラー: ' + error.message); return; }
  if (!data?.ok) {
    const msg = data?.reason === 'slots_full' ? '先着100社枠が満枠のため付与できません。'
      : data?.reason === 'forfeited_rejoin_standard_price' ? '過去に解約済みのアカウントのため、再契約は通常価格（¥14,800）となります。'
      : '付与できませんでした: ' + (data?.reason || '');
    notify(msg); return;
  }
  await logAdmin('創設パートナー枠確定（排他制御）', `${label} / 残${data.remaining}枠`);
  await Promise.all([loadPublicData(), loadAdminData()]);
  notify(`創設メンバー枠を確定しました（残り ${data.remaining} 社）。`);
  renderAll();
}

async function adminForfeitFounding(uid, label) {
  if (!sb || !isAdmin() || !confirm('この会員の創設メンバー契約を解約（失効）にしますか？\n※再契約時は通常価格¥14,800扱いになります。')) return;
  const { error } = await sb.rpc('forfeit_founding_partner_slot', { p_user_id: uid });
  if (error) { notify('処理エラー: ' + error.message); return; }
  await logAdmin('創設枠解約・失効', label);
  await Promise.all([loadPublicData(), loadAdminData()]);
  notify('創設メンバー枠を解約済（再契約時は通常価格）へ更新しました。');
  renderAll();
}

// =========================================================================
// 7. USER, PASSWORD RESET, STANDARDIZED LISTING SUBMIT & ADMIN CORE ACTIONS
// =========================================================================
async function handleAuth(e) {
  e.preventDefault();
  if (st.busy || !sb) return;
  const email = document.getElementById('a-email').value.trim();
  const password = document.getElementById('a-pass').value;
  st.busy = true; renderMain();
  try {
    if (st.authMode === 'signup') {
      const isCorp = st.authRole === 'corporation';
      const compName = isCorp ? (document.getElementById('a-comp')?.value.trim() || '') : null;
      if (isCorp && !compName) throw new Error('法人登録の場合は会社名を入力してください。');
      const isMinor = !isCorp && Boolean(document.getElementById('a-minor')?.checked);
      const wantsFounding = isCorp && Boolean(document.getElementById('a-founding')?.checked);

      const { data, error } = await sb.auth.signUp({
        email, password,
        options: {
          emailRedirectTo: `${location.origin}${location.pathname}#mypage`,
          data: {
            display_name: document.getElementById('a-name').value.trim() || (isCorp ? '法人担当者' : 'RELAY会員'),
            company_name: compName,
            user_category: isCorp ? 'corporation' : 'individual',
            is_minor: isMinor,
            wants_founding_partner: wantsFounding
          }
        }
      });
      if (error) throw error;
      notify(data.session
        ? (wantsFounding ? '法人会員登録が完了しました（創設パートナー枠希望として受付済・事務局審査をお待ちください）。' : '会員登録・ログインが完了しました。')
        : '確認メールを送信しました。メール内のリンクを開いて認証してください。');
    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      notify('ログインしました。');
    }
  } catch (err) { notify('認証エラー: ' + (err.message || err)); }
  finally { st.busy = false; renderAll(); }
}

async function handlePasswordResetRequest(e) {
  e.preventDefault();
  if (st.busy || !sb) return;
  const email = document.getElementById('a-reset-email').value.trim();
  if (!email) return;
  st.busy = true; renderMain();
  try {
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}${location.pathname}#mypage`
    });
    if (error) throw error;
    notify('パスワード再設定用のメールを送信しました。メール内のリンクを開いてください。');
    st.authMode = 'login';
  } catch (err) {
    notify('再設定メール送信エラー: ' + (err.message || err));
  } finally {
    st.busy = false; renderMain();
  }
}

async function handlePasswordUpdate(e) {
  e.preventDefault();
  if (st.busy || !sb) return;
  const newPassword = document.getElementById('a-new-pass').value;
  st.busy = true; renderMain();
  try {
    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) throw error;
    st.passwordRecoveryMode = false;
    notify('新しいパスワードへの変更が完了しました。');
  } catch (err) {
    notify('パスワード更新エラー: ' + (err.message || err));
  } finally {
    st.busy = false; renderAll();
  }
}

async function signOut() { if (sb) await sb.auth.signOut(); st.passwordRecoveryMode = false; notify('ログアウトしました。'); go('home'); }

async function toggleLike(e, t, id) {
  if (e) e.stopPropagation();
  if (!st.user || !sb) { notify('スキ（保存）にはログインが必要です。'); return; }
  const k = lkKey(t, id), ex = st.myLikes[k];
  try {
    if (ex) {
      await sb.from('likes').delete().eq('id', ex);
      delete st.myLikes[k]; st.likeCounts[k] = Math.max(0, (st.likeCounts[k] || 1) - 1);
    } else {
      const { data, error } = await sb.from('likes').insert({ target_type: t, target_id: String(id), user_id: st.user.id }).select().single();
      if (error) throw error;
      st.myLikes[k] = data.id; st.likeCounts[k] = (st.likeCounts[k] || 0) + 1;
    }
    renderMain(); if (st.drawerId) renderDrawer();
  } catch (err) { notify('スキエラー: ' + err.message); }
}

async function postQuestion(e, t, id, sellerId) {
  e.preventDefault();
  const targetItem = findItemByKindAndId(t, id);
  if (targetItem?.isSeed) { notify('サンプル（架空の記入例）には公開質問を投稿できません。'); return; }
  if (st.busy || !st.user || !sb) return;
  const body = document.getElementById(`q-in-${t}-${id}`).value.trim(); if (!body) return;
  st.busy = true;
  try {
    const name = st.profile?.company_name ? `${st.profile.company_name}（${st.profile.display_name || '担当'}）` : (st.profile?.display_name || 'RELAY会員');
    const { error } = await sb.from('listing_questions').insert({
      target_type: t, target_id: String(id), author_id: st.user.id, author_name: name,
      is_seller_reply: Boolean(sellerId && st.user.id === sellerId), body
    });
    if (error) throw error;
    await loadQuestions(t, id); notify('質問コメントを投稿しました。');
  } catch (err) { notify('投稿エラー: ' + err.message); }
  finally { st.busy = false; if (st.drawerId) renderDrawer(); else renderMain(); }
}

async function submitListing(e) {
  e.preventDefault();
  if (st.busy) return;
  if (st.siteSettings.maintenance_mode && !isAdmin()) { notify('メンテナンス中のため新規出品を一時停止しています。'); return; }
  if (!st.user || !sb) { notify('出品にはログインが必要です。'); go('mypage'); return; }
  if (st.profile?.is_suspended) { notify('アカウントが制限されているため出品できません。'); return; }

  st.busy = true;
  const submitBtn = e.target?.querySelector('button[type="submit"]');
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'アップロード・保存中...'; }
  try {
    const uid = st.user.id;
    const imgFiles = Array.from(document.getElementById('s-pub-imgs')?.files || []).slice(0, 3);
    const pubPdfFile = document.getElementById('s-pub-pdf')?.files?.[0] || null;
    const privPdfFile = document.getElementById('s-priv-pdf')?.files?.[0] || null;

    const mediaUrls = [];
    for (let i = 0; i < imgFiles.length; i++) {
      const url = await uploadToBucket('relay-public', imgFiles[i], `img${i}`);
      if (url) mediaUrls.push(url);
    }
    const publicPdfUrl = pubPdfFile ? await uploadToBucket('relay-public', pubPdfFile, 'pubpdf') : null;
    const privatePdfPath = privPdfFile ? await uploadToBucket('relay-private', privPdfFile, 'privpdf') : null;

    if (st.submitType === 'idea') {
      const attrVal = document.getElementById('s-i-attr').value;
      const isMinor = Boolean(document.getElementById('s-i-minor').checked || attrVal.includes('18歳未満'));
      const budget = document.getElementById('s-i-budget').value.trim() || '条件協議';
      const { data: c, error } = await sb.from('ideas').insert({
        media_urls: mediaUrls, public_pdf_url: publicPdfUrl,
        author_id: uid, author_attribute: attrVal,
        is_minor_project: isMinor, title: document.getElementById('s-i-title').value.trim(),
        category: attrVal, public_pitch: document.getElementById('s-i-pitch').value.trim(),
        preferred_scheme: document.getElementById('s-i-scheme').value, budget_scale_text: budget
      }).select().single();
      if (error) throw error;
      await sb.from('idea_secrets').insert({
        private_pdf_path: privatePdfPath,
        idea_id: c.id, core_architecture: document.getElementById('s-i-core').value.trim(),
        monetization_logic: budget, prototype_note: isMinor ? '18歳未満・親権者同意ゲート' : '標準'
      });
      st.aiMemo = '';
      clearSubmitDraft('idea', true);
      notify('次世代アイデアを出品しました！'); await loadPublicData(); go('seller');
    } else if (st.submitType === 'part') {
      const price = parseInt(document.getElementById('s-p-price').value, 10);
      if (isNaN(price) || price < 30000) throw new Error('最低出品価格は¥30,000です。');
      const cleanEl = document.getElementById('s-p-clean');
      if (cleanEl && !cleanEl.checked) throw new Error('個人情報・旧顧客データの消去および権利確認にチェックを入れてください。');

      const sum = document.getElementById('s-p-sum').value.trim();
      const license = (document.getElementById('s-p-license')?.value || '').trim();
      const support = (document.getElementById('s-p-support')?.value || '').trim();
      const saving = (document.getElementById('s-p-saving')?.value || '').trim();
      const rawItems = document.getElementById('s-p-items').value.split('\n').map(x => x.trim()).filter(Boolean);
      const cleanedRaw = rawItems.filter(x => !/^【(権利形態|引き継ぎ|削減目安|データ確認)】/.test(x));
      const specHeaders = [
        license ? `【権利形態】${license}` : '',
        support ? `【引き継ぎ】${support}` : '',
        saving ? `【削減目安】${saving}` : '',
        '【データ確認】個人情報・旧顧客データ完全消去済'
      ].filter(Boolean);
      const items = [...specHeaders, ...(cleanedRaw.length ? cleanedRaw : [sum])];

      const { error } = await sb.from('assets').insert({
        media_urls: mediaUrls, public_pdf_url: publicPdfUrl,
        author_id: uid, title: document.getElementById('s-p-title').value.trim(),
        category: document.getElementById('s-p-cat').value, price_yen: price,
        summary: sum, included_items: items, status: 'active'
      });
      if (error) throw error;
      st.aiMemo = '';
      clearSubmitDraft('part', true);
      notify('事業資産（解体パーツ）を出品しました！'); await loadPublicData(); go('seller');
    } else {
      const loss = document.getElementById('s-r-loss').value.trim() || '-¥3,000,000';
      const { data: c, error } = await sb.from('reports').insert({
        media_urls: mediaUrls, public_pdf_url: publicPdfUrl,
        author_id: uid, title: document.getElementById('s-r-title').value.trim(),
        industry: document.getElementById('s-r-ind').value, duration_text: document.getElementById('s-r-dur').value.trim(),
        loss_amount_text: loss, free_summary: document.getElementById('s-r-free').value.trim(), is_published: true
      }).select().single();
      if (error) throw error;
      await sb.from('report_secrets').insert({
        private_pdf_path: privatePdfPath,
        report_id: c.id, pl_data_json: [['撤退最終月','公開参照','算定中','算定中',loss]],
        fatal_cause_detail: document.getElementById('s-r-cause').value.trim(),
        reusable_lesson: document.getElementById('s-r-lesson').value.trim()
      });
      st.aiMemo = '';
      clearSubmitDraft('report', true);
      notify('検死レポートを公開しました！'); await loadPublicData(); go('seller');
    }
  } catch (err) { notify('出品エラー: ' + (err.message || err)); }
  finally { st.busy = false; renderMain(); }
}

function openEditModal(kind, id) {
  const normKind = kind === 'part' ? 'asset' : kind;
  const item = findItemByKindAndId(normKind, id);
  if (!item || item.isSeed) { notify('サンプルデータは編集できません。'); return; }
  st.editTarget = { kind: normKind, item };
  st.editAnnouncementTarget = null;
  document.getElementById('edit-modal-body').innerHTML = `
    <div class="flex items-center justify-between pb-3 mb-4 border-b border-[#DCE2DE]"><h3 class="f-serif text-base font-bold text-[#101D2B]">出品内容の編集</h3><button onclick="closeEditModal()" class="w-8 h-8 r-btn-outline text-xs">✕</button></div>
    <form onsubmit="saveEditListing(event)" class="space-y-3 text-sm">
      <div><label class="block text-xs font-medium mb-1">タイトル</label><input id="ed-title" required value="${esc(item.title)}" class="w-full px-3 py-2 r-input"/></div>
      ${normKind === 'idea' ? `
        <div><label class="block text-xs font-medium mb-1">希望条件・予算規模</label><input id="ed-terms" value="${esc(item.terms)}" class="w-full px-3 py-2 r-input"/></div>
        <div><label class="block text-xs font-medium mb-1">公開概要</label><textarea id="ed-pitch" rows="4" required class="w-full px-3 py-2 r-input">${esc(item.problem)}</textarea></div>
      ` : normKind === 'asset' ? `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="block text-xs font-medium mb-1">カテゴリ</label><input id="ed-cat" value="${esc(item.cat)}" class="w-full px-3 py-2 r-input"/></div>
          <div><label class="block text-xs font-medium mb-1">譲渡価格（最低¥30,000）</label><input id="ed-price" type="number" min="30000" value="${Number(item.price)}" class="w-full px-3 py-2 r-input f-mono"/></div>
        </div>
        <div><label class="block text-xs font-medium mb-1">概要</label><textarea id="ed-sum" rows="3" required class="w-full px-3 py-2 r-input">${esc(item.summary)}</textarea></div>
        <div><label class="block text-xs font-medium mb-1">取引条件・同梱項目（1行1項目）</label><textarea id="ed-items" rows="4" class="w-full px-3 py-2 r-input">${esc((item.items||[]).join('\n'))}</textarea></div>
      ` : `
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><label class="block text-xs font-medium mb-1">撤退期間</label><input id="ed-term" value="${esc(item.term)}" class="w-full px-3 py-2 r-input"/></div>
          <div><label class="block text-xs font-medium mb-1">純損失額</label><input id="ed-loss" value="${esc(item.loss)}" class="w-full px-3 py-2 r-input f-mono"/></div>
        </div>
        <div><label class="block text-xs font-medium mb-1">無料公開パート</label><textarea id="ed-free" rows="4" required class="w-full px-3 py-2 r-input">${esc(item.freeBody)}</textarea></div>
      `}
      <div class="flex justify-end gap-2 pt-3 border-t border-[#DCE2DE]">
        <button type="button" onclick="closeEditModal()" class="px-4 py-2 r-btn-outline text-xs">キャンセル</button>
        <button type="submit" class="px-5 py-2 r-btn-primary text-xs">変更を保存する</button>
      </div>
    </form>`;
  document.getElementById('edit-modal').classList.replace('hidden', 'flex');
}

function closeEditModal() {
  st.editTarget = null;
  st.editAnnouncementTarget = null;
  document.getElementById('edit-modal').classList.replace('flex', 'hidden');
}

async function saveEditListing(e) {
  e.preventDefault();
  if (!sb || !st.editTarget) return;
  const { kind, item } = st.editTarget;
  try {
    if (kind === 'idea') {
      const { error } = await sb.from('ideas').update({ title: document.getElementById('ed-title').value.trim(), budget_scale_text: document.getElementById('ed-terms').value.trim(), public_pitch: document.getElementById('ed-pitch').value.trim() }).eq('id', item.id);
      if (error) throw error;
    } else if (kind === 'asset') {
      const price = parseInt(document.getElementById('ed-price').value, 10);
      if (price < 30000) throw new Error('最低価格は¥30,000です。');
      const items = document.getElementById('ed-items').value.split('\n').map(x => x.trim()).filter(Boolean);
      const { error } = await sb.from('assets').update({ title: document.getElementById('ed-title').value.trim(), category: document.getElementById('ed-cat').value.trim(), price_yen: price, summary: document.getElementById('ed-sum').value.trim(), included_items: items }).eq('id', item.id);
      if (error) throw error;
    } else {
      const { error } = await sb.from('reports').update({ title: document.getElementById('ed-title').value.trim(), duration_text: document.getElementById('ed-term').value.trim(), loss_amount_text: document.getElementById('ed-loss').value.trim(), free_summary: document.getElementById('ed-free').value.trim() }).eq('id', item.id);
      if (error) throw error;
    }
    if (isAdmin()) await logAdmin(`出品編集 (${kind})`, item.title);
    closeEditModal(); await loadPublicData(); notify('出品内容を更新しました。'); renderMain();
  } catch (err) { notify('更新エラー: ' + err.message); }
}

async function deleteListing(kind, id) {
  const item = findItemByKindAndId(kind, id);
  const title = item?.title || 'この出品';
  if (!sb || !confirm(`「${title}」を完全に削除しますか？`)) return;
  const tbl = kind === 'idea' ? 'ideas' : ((kind === 'asset' || kind === 'part') ? 'assets' : 'reports');
  const { error } = await sb.from(tbl).delete().eq('id', id);
  if (error) { notify('削除エラー: ' + error.message); return; }
  if (isAdmin()) await logAdmin(`出品削除 (${tbl})`, title);
  await loadPublicData(); notify('出品を削除しました。'); renderMain();
}

async function adminCreateAnnouncement(e) {
  e.preventDefault();
  if (!sb || !isAdmin()) return;
  const f = e.target;
  const row = {
    category: f.category.value.trim() || 'お知らせ',
    title: f.title.value.trim(),
    body: f.body.value.trim(),
    published_date: f.published_date.value || todayIso(),
    is_pinned: f.is_pinned.checked,
    is_published: f.is_published.checked
  };
  const { error } = await sb.from('announcements').insert(row);
  if (error) { notify('お知らせ投稿エラー: ' + error.message); return; }
  await logAdmin('お知らせ新規配信', row.title);
  f.reset();
  await Promise.all([loadPublicData(), loadAdminData()]);
  notify('お知らせを公開・保存しました！');
  renderAll();
}

function openEditAnnouncementModal(id) {
  const a = st.adminAnnouncements.find(x => String(x.id) === String(id));
  if (!a) return;
  st.editAnnouncementTarget = a;
  st.editTarget = null;
  document.getElementById('edit-modal-body').innerHTML = `
    <div class="flex items-center justify-between pb-3 mb-4 border-b border-[#DCE2DE]">
      <h3 class="f-serif text-base font-bold text-[#101D2B]">お知らせの編集</h3>
      <button onclick="closeEditModal()" class="w-8 h-8 r-btn-outline text-xs">✕</button>
    </div>
    <form onsubmit="saveEditAnnouncement(event)" class="space-y-3 text-sm">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div><label class="block text-xs font-medium mb-1">カテゴリ</label><input id="ed-ann-cat" required value="${esc(a.category)}" class="w-full px-3 py-2 r-input"/></div>
        <div><label class="block text-xs font-medium mb-1">公開日</label><input id="ed-ann-date" type="date" required value="${esc(a.published_date)}" class="w-full px-3 py-2 r-input f-mono"/></div>
      </div>
      <div><label class="block text-xs font-medium mb-1">タイトル</label><input id="ed-ann-title" required value="${esc(a.title)}" class="w-full px-3 py-2 r-input"/></div>
      <div><label class="block text-xs font-medium mb-1">本文</label><textarea id="ed-ann-body" rows="5" required class="w-full px-3 py-2 r-input">${esc(a.body)}</textarea></div>
      <div class="flex flex-wrap gap-4 text-xs pt-1">
        <label class="flex items-center gap-1.5"><input id="ed-ann-pin" type="checkbox" ${a.is_pinned?'checked':''}/><span>上部にピン留めする</span></label>
        <label class="flex items-center gap-1.5"><input id="ed-ann-pub" type="checkbox" ${a.is_published?'checked':''}/><span>公開する</span></label>
      </div>
      <div class="flex justify-end gap-2 pt-3 border-t border-[#DCE2DE]">
        <button type="button" onclick="closeEditModal()" class="px-4 py-2 r-btn-outline text-xs">キャンセル</button>
        <button type="submit" class="px-5 py-2 r-btn-primary text-xs">変更を保存する</button>
      </div>
    </form>`;
  document.getElementById('edit-modal').classList.replace('hidden', 'flex');
}

async function saveEditAnnouncement(e) {
  e.preventDefault();
  if (!sb || !isAdmin() || !st.editAnnouncementTarget) return;
  const id = st.editAnnouncementTarget.id;
  const patch = {
    category: document.getElementById('ed-ann-cat').value.trim(),
    published_date: document.getElementById('ed-ann-date').value,
    title: document.getElementById('ed-ann-title').value.trim(),
    body: document.getElementById('ed-ann-body').value.trim(),
    is_pinned: document.getElementById('ed-ann-pin').checked,
    is_published: document.getElementById('ed-ann-pub').checked
  };
  const { error } = await sb.from('announcements').update(patch).eq('id', id);
  if (error) { notify('更新エラー: ' + error.message); return; }
  await logAdmin('お知らせ編集', patch.title);
  closeEditModal();
  await Promise.all([loadPublicData(), loadAdminData()]);
  notify('お知らせを更新しました。');
  renderAll();
}

async function adminToggleAnnouncement(id, field, val) {
  if (!sb || !isAdmin()) return;
  const { error } = await sb.from('announcements').update({ [field]: val }).eq('id', id);
  if (error) { notify('更新エラー: ' + error.message); return; }
  await logAdmin(`お知らせ状態変更 (${field}=${val})`, id);
  await Promise.all([loadPublicData(), loadAdminData()]);
  notify('お知らせの設定を更新しました。');
  renderAll();
}

async function sendOffer(tType, tId, sellerId, scheme, amt, isMinor) {
  const targetItem = findItemByKindAndId(tType, tId);
  if (targetItem?.isSeed) { notify('サンプル（架空の記入例）にはオファーを送信できません。'); return; }
  if (st.busy || st.sentOffersMap[tId]) return;
  if (st.siteSettings.maintenance_mode && !isAdmin()) { notify('メンテナンス中のため一時停止しています。'); return; }
  if (!st.user || !sb) { notify('オファー送信にはログインが必要です。'); closeDrawer(); go('mypage'); return; }
  st.busy = true; renderDrawer();
  try {
    const { data: of, error } = await sb.from('offers').insert({
      target_type: tType, target_id: tId, seller_id: sellerId || st.user.id, buyer_id: st.user.id,
      offer_scheme: scheme, proposed_amount_yen: amt || null,
      message: `RELAY経由の${scheme}オファー申込`,
      requires_parental_consent: Boolean(isMinor),
      status: isMinor ? 'awaiting_parental_consent' : 'pending_admin'
    }).select().single();
    if (error) throw error;
    await loadUserBundle(); closeDrawer();
    notify('オファーを送信しました！専用取引ルームを開きます。');
    go('deals', { dealId: of.id });
  } catch (err) { notify('オファーエラー: ' + err.message); }
  finally { st.busy = false; }
}

async function sendDealMsg(e, offerId) {
  e.preventDefault();
  if (st.busy || !sb || !st.user) return;
  const inp = document.getElementById('deal-msg-in');
  const body = inp.value.trim(); if (!body) return;
  const of = st.offers.find(x => x.id === offerId);
  const role = isAdmin() ? 'admin' : (of?.buyer_id === st.user.id ? 'buyer' : 'seller');
  const name = isAdmin() ? 'RELAY運営事務局（マイスト）' : (st.profile?.company_name ? `${st.profile.company_name}（${st.profile.display_name||'担当'}）` : (st.profile?.display_name || 'RELAY会員'));
  st.busy = true;
  try {
    const { error } = await sb.from('offer_messages').insert({ offer_id: offerId, sender_id: st.user.id, sender_name: name, sender_role: role, body });
    if (error) throw error;
    inp.value = ''; await loadDealMsgs(offerId); renderMain(); scrollDealChatToBottom();
  } catch (err) { notify('送信エラー: ' + err.message); }
  finally { st.busy = false; }
}

async function setOfferStatus(offerId, status) {
  if (!sb || !isAdmin()) return;
  const { error } = await sb.from('offers').update({ status }).eq('id', offerId);
  if (error) { notify('更新エラー: ' + error.message); return; }
  await logAdmin(`取引ステータス変更 → ${status}`, offerId);
  await loadUserBundle(); notify(`取引ステータスを「${fmtStatus(status)}」に更新しました。`); renderMain();
}

async function deleteOfferAdmin(offerId) {
  if (!sb || !isAdmin() || !confirm('この取引データを削除しますか？')) return;
  await sb.from('offers').delete().eq('id', offerId);
  await logAdmin('取引削除', offerId);
  if (st.activeDealId === offerId) st.activeDealId = null;
  await loadUserBundle(); notify('取引データを削除しました。'); renderMain();
}

async function postReview(e, offerId, revieweeId) {
  e.preventDefault();
  if (st.busy || !sb || !st.user || !revieweeId) return;
  st.busy = true;
  try {
    const { error } = await sb.from('user_reviews').insert({
      offer_id: offerId, reviewer_id: st.user.id,
      reviewer_name: st.profile?.company_name || st.profile?.display_name || 'RELAY会員',
      reviewee_id: revieweeId, rating: st.selectedRating,
      comment: document.getElementById('rev-comment').value.trim()
    });
    if (error) throw error;
    await loadPublicData(); notify('取引評価を投稿しました！'); renderMain();
  } catch (err) { notify('評価エラー: ' + err.message); }
  finally { st.busy = false; }
}

async function adminUpdateUser(uid, patch, label) {
  if (!sb || !isAdmin()) return;
  const { error } = await sb.from('profiles').update(patch).eq('id', uid);
  if (error) { notify('更新エラー: ' + error.message); return; }
  await logAdmin(label, uid); await loadAdminData(); notify(`${label} を反映しました。`); renderMain();
}

async function adminSaveSettings(e) {
  e.preventDefault();
  if (!sb || !isAdmin()) return;
  const patch = {
    banner_enabled: document.getElementById('set-b-en').checked,
    banner_text: document.getElementById('set-b-txt').value.trim(),
    maintenance_mode: document.getElementById('set-maint').checked,
    show_samples: document.getElementById('set-samples').checked,
    pro_remaining_slots: parseInt(document.getElementById('set-slots').value, 10) || 0,
    launch_date: document.getElementById('set-launch-date').value || '2026-12-20',
    free_until_date: document.getElementById('set-free-until').value || '2027-06-20',
    updated_at: new Date().toISOString()
  };
  const { error } = await sb.from('site_settings').update(patch).eq('id', 'default');
  if (error) { notify('設定保存エラー: ' + error.message); return; }
  st.siteSettings = { ...st.siteSettings, ...patch };
  await logAdmin('サイト設定更新', `開始:${patch.launch_date} / 無料期限:${patch.free_until_date} / 残枠:${patch.pro_remaining_slots}`);
  await loadAdminData(); notify('サイト設定を保存・即時反映しました。'); renderAll();
}

async function adminDeleteItem(tbl, id, label) {
  if (!sb || !isAdmin() || !confirm(`この${label}を削除しますか？`)) return;
  await sb.from(tbl).delete().eq('id', id);
  await logAdmin(`${label}削除`, id);
  await Promise.all([loadPublicData(), loadAdminData()]);
  notify(`${label}を削除しました。`); renderMain();
}
