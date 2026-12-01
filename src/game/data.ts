import type {
  ElectionEvent,
  EncyclopediaEntry,
  HeroPreset,
  LandmarkInfo,
  PolicyItem,
  RivalCandidate,
} from './types';

const assetBase = `${import.meta.env.BASE_URL}assets/clay`;

export const HERO_PRESETS: HeroPreset[] = [
  {
    id: 'hero-orange',
    defaultName: '小陽',
    nickname: '熱血小隊長',
    colorName: '陽光橘',
    colorHex: '#FF7E47',
    avatarUrl: `${assetBase}/hero-orange.jpg`,
    tagline: '元氣滿滿，最喜歡和街坊鄰居打招呼！',
    bio: '幸福國小自治會長、社區跳繩隊隊長、小小志工團發起人。',
    bonusGroup: 'elder',
  },
  {
    id: 'hero-green',
    defaultName: '小森',
    nickname: '環保小博士',
    colorName: '森林綠',
    colorHex: '#52C47C',
    tagline: '想讓城市到處都有大樹與安全人行道！',
    bio: '自然科學社社長、校園資源回收小尖兵、城市種樹計畫推廣員。',
    bonusGroup: 'youth',
  },
  {
    id: 'hero-blue',
    defaultName: '小海',
    nickname: '點子建築師',
    colorName: '海洋藍',
    colorHex: '#4DA6FF',
    tagline: '擅長規劃公園遊戲場與圖書館！',
    bio: '積木創意大賽冠軍、兒童遊戲場設計小顧問、繪本故事小志工。',
    bonusGroup: 'family',
  },
  {
    id: 'hero-pink',
    defaultName: '小莓',
    nickname: '暖心小天使',
    colorName: '莓果粉',
    colorHex: '#FF77A9',
    tagline: '關心同學營養午餐與長輩照顧站！',
    bio: '學校營養午餐小委員、社區樂齡共餐小幫手、合唱團副團長。',
    bonusGroup: 'family',
  },
];

export const INITIAL_RIVALS: RivalCandidate[] = [
  {
    id: 'rival-bun',
    name: '饅頭伯',
    ballotNumber: 2,
    colorHex: '#E86F52',
    avatarUrl: `${assetBase}/rival-bun.jpg`,
    slogan: '每天一顆熱騰騰肉包，大家吃飽飽！',
    approval: 32,
  },
  {
    id: 'rival-rule',
    name: '規矩姊',
    ballotNumber: 3,
    colorHex: '#5B8FB9',
    avatarUrl: `${assetBase}/rival-rule.jpg`,
    slogan: '準時排隊有禮貌，城市整齊一百分！',
    approval: 31,
  },
];

export const POLICY_ITEMS: PolicyItem[] = [
  {
    id: 'policy-playground',
    title: '每區都有共融公園溜滑梯',
    icon: '🛝',
    summary: '讓小朋友與輪椅朋友都能一起開心玩耍的無障礙遊戲場。',
    targetGroup: 'family',
    bonusPoints: 8,
  },
  {
    id: 'policy-sidewalk',
    title: '安全通學人行道與斑馬線',
    icon: '🚸',
    summary: '把學校周邊人行道拓寬、加裝護欄，走路上下學更安心。',
    targetGroup: 'family',
    bonusPoints: 8,
  },
  {
    id: 'policy-elder-bus',
    title: '阿公阿嬤免費愛心公車',
    icon: '🚌',
    summary: '低底盤電動公車直達醫院與傳統市場，長輩出門好方便。',
    targetGroup: 'elder',
    bonusPoints: 9,
  },
  {
    id: 'policy-night-market',
    title: '乾淨明亮的環保夜市',
    icon: '🏮',
    summary: '推廣自備餐盒折扣與油煙淨化，逛夜市好吃又不髒亂！',
    targetGroup: 'elder',
    bonusPoints: 7,
  },
  {
    id: 'policy-bike',
    title: '微笑單車專用道串聯全市',
    icon: '🚲',
    summary: '增加公共自行車站點與遮陽樹蔭，通勤低碳又健康。',
    targetGroup: 'youth',
    bonusPoints: 9,
  },
  {
    id: 'policy-library',
    title: '假日延長開放的星空圖書館',
    icon: '📚',
    summary: '增添漫畫繪本與自習空間，還有免費手作故事屋！',
    targetGroup: 'youth',
    bonusPoints: 8,
  },
];

export const LANDMARKS: LandmarkInfo[] = [
  {
    id: 'market',
    name: '傳統早市',
    icon: '🥬',
    shortDesc: '發送合法文宣面紙包，和買菜鄉親親切握手！',
    apCost: 1,
    energyCost: 15,
    moneyCost: 2500,
    kind: 'minigame-market',
    unlockEncyclopediaId: 'tissue',
  },
  {
    id: 'street',
    name: '大街巷弄（宣傳車）',
    icon: '🚐',
    shortDesc: '開著可愛宣傳車掃街拜票，注意醫院學校靜音區！',
    apCost: 1,
    energyCost: 15,
    moneyCost: 3500,
    kind: 'minigame-truck',
    unlockEncyclopediaId: 'bulletin',
  },
  {
    id: 'temple',
    name: '媽祖廟口大埕',
    icon: '🏯',
    shortDesc: '舉辦「廟口開講」，傾聽里長與長輩的心聲。',
    apCost: 1,
    energyCost: 12,
    moneyCost: 1500,
    kind: 'quiz',
    unlockEncyclopediaId: 'draw',
  },
  {
    id: 'school',
    name: '幸福國小校門口',
    icon: '🏫',
    shortDesc: '和接送孩子的家長與志工媽媽問好交流政見。',
    apCost: 1,
    energyCost: 12,
    moneyCost: 1000,
    kind: 'quiz',
  },
  {
    id: 'tv',
    name: '市民電視台',
    icon: '📺',
    shortDesc: '參加三方電視政見辯論會，向全市民清楚說明你的計畫！',
    apCost: 1,
    energyCost: 18,
    moneyCost: 2000,
    kind: 'quiz',
    unlockEncyclopediaId: 'fakenews',
  },
  {
    id: 'station',
    name: '幸福車站廣場',
    icon: '🚆',
    shortDesc: '早晨通勤族與青年聚集地，發送政見小摺頁！',
    apCost: 1,
    energyCost: 12,
    moneyCost: 1500,
    kind: 'quiz',
  },
  {
    id: 'nightmarket',
    name: '寶島觀光夜市',
    icon: '🏮',
    shortDesc: '晚上最熱鬧！和攤商、逛街親子擊掌拜票！',
    apCost: 1,
    energyCost: 14,
    moneyCost: 2000,
    kind: 'quiz',
  },
  {
    id: 'hq',
    name: '競選總部（喝珍奶休息）',
    icon: '🧋',
    shortDesc: '回總部喝杯珍珠奶茶恢復活力，還能整理合法小額募款！',
    apCost: 1,
    energyCost: 0,
    moneyCost: 0,
    kind: 'rest',
  },
];

export const LANDMARK_EVENTS: Record<
  'temple' | 'school' | 'tv' | 'station' | 'nightmarket',
  ElectionEvent[]
> = {
  temple: [
    {
      id: 'temple-talk-1',
      title: '廟口大埕開講：阿公阿嬤的煩惱',
      badge: '廟口開講',
      description:
        '大樹下坐滿搖扇子的長輩，陳阿公舉手問：「小朋友市長候選人，市場旁邊馬路車子開好快，我們推菜籃過馬路好緊張喔，你怎麼辦？」',
      choices: [
        {
          id: 't1-a',
          label: '承諾加畫大字行人穿越道、延長綠燈秒數！',
          feedback: '阿公阿嬤點頭拍手：「這最實用啦！我們走路就不用趕了！」',
          delta: { elder: 8, family: 4, integrity: 2 },
        },
        {
          id: 't1-b',
          label: '開玩笑說「那我請大家搭計程車」，大家笑成一團。',
          feedback: '氣氛很歡樂，但長輩覺得不夠實際，沒能解決問題。',
          delta: { elder: 2, youth: 1 },
        },
      ],
    },
    {
      id: 'temple-talk-2',
      title: '廟口大埕開講：社區垃圾桶',
      badge: '廟口開講',
      description:
        '里長伯拿著麥克風說：「廟口夜市大家都很愛逛，但有時候垃圾滿出來，候選人有什麼好點子？」',
      choices: [
        {
          id: 't2-a',
          label: '推動「自備環保碗折 5 元」加上分類回收站！',
          feedback: '年輕人和攤商都覺得很棒，市容又能變乾淨！',
          delta: { elder: 5, youth: 7, integrity: 2 },
        },
        {
          id: 't2-b',
          label: '乾脆禁止在廟口吃東西！',
          feedback: '攤商們嚇了一跳，覺得太嚴格了啦！',
          delta: { elder: -4, youth: 2 },
        },
      ],
    },
  ],
  school: [
    {
      id: 'school-gate-1',
      title: '幸福國小校門口：書包好重喔',
      badge: '通學拜票',
      description:
        '導護媽媽與小學生正在等紅綠燈，一位家長問：「學校周邊一到放學就大塞車，孩子還要背好重的書包，你能改善嗎？」',
      choices: [
        {
          id: 's1-a',
          label: '規劃「家長接送避車彎」並在教室增設個人置物櫃！',
          feedback: '家長和小朋友同時歡呼：「太貼心了吧！」',
          delta: { family: 9, youth: 3, integrity: 2 },
        },
        {
          id: 's1-b',
          label: '發給大家彩色氣球，先拍照再說！',
          feedback: '小朋友很開心拿到氣球，但家長更想聽具體做法。',
          delta: { family: 3 },
        },
      ],
    },
  ],
  tv: [
    {
      id: 'tv-debate-1',
      title: '市民電視台：政見辯論交鋒',
      badge: '電視直播',
      description:
        '主播提問：「競爭對手饅頭伯說他能讓所有公車明天就變免費，請問你怎麼看市政府的預算規劃？」',
      choices: [
        {
          id: 'tv1-a',
          label: '誠實說明預算有限，先從長輩與學生優惠開始分階段推動！',
          feedback: '觀眾大讚你有責任感又誠實，不亂開空頭支票！',
          delta: { youth: 8, family: 5, integrity: 5 },
        },
        {
          id: 'tv1-b',
          label: '不甘示弱喊出「那我加碼送全市民免費腳踏車！」',
          feedback: '現場雖然驚呼連連，但大家事後懷疑錢從哪裡來…',
          delta: { elder: 2, integrity: -6 },
        },
      ],
    },
  ],
  station: [
    {
      id: 'station-1',
      title: '幸福車站廣場：早安通勤族！',
      badge: '車站拜票',
      description:
        '早上上班上課人潮好多！一位騎微笑單車的哥哥停下來問：「車站前面腳踏車常常停不下，公車轉乘也有點慢，有改善計畫嗎？」',
      choices: [
        {
          id: 'st1-a',
          label: '增設雙層單車停車架＋公車捷運轉乘優惠！',
          feedback: '通勤族紛紛比讚：「這真的打中我們每天的痛點！」',
          delta: { youth: 10, family: 4, integrity: 2 },
        },
        {
          id: 'st1-b',
          label: '笑著揮揮手發政見小卡，祝大家上班加油！',
          feedback: '雖然很親切，但大家更想看到具體交通對策。',
          delta: { youth: 4, elder: 2 },
        },
      ],
    },
  ],
  nightmarket: [
    {
      id: 'nightmarket-1',
      title: '寶島觀光夜市：邊逛邊聽民意！',
      badge: '夜市掃街',
      description:
        '夜市霓虹燈閃閃發亮，賣雞排與木瓜牛奶的老闆笑著問：「候選人！很多外地遊客都不知道我們夜市哪裡有廁所和垃圾桶，怎麼辦？」',
      choices: [
        {
          id: 'nm1-a',
          label: '設計可愛「夜市導覽立牌」＋增加親子友善廁所與回收站！',
          feedback: '攤商與逛夜市的親子家庭一起歡呼鼓掌！',
          delta: { family: 7, elder: 6, youth: 4, integrity: 2 },
        },
        {
          id: 'nm1-b',
          label: '買了十杯木瓜牛奶請現場路人喝拉票！',
          feedback: '小心！請選民吃喝超過規定金額會有「疑似賄選」疑慮喔！',
          delta: { elder: 2, integrity: -10, money: -1500 },
          unlockEncyclopediaId: 'antibuy',
        },
      ],
    },
  ],
};

export const DAILY_RANDOM_EVENTS: ElectionEvent[] = [
  {
    id: 'evt-bribe',
    title: '神祕人物遞來的「茶葉禮盒」',
    badge: '反賄選考驗',
    description:
      '有一位自稱贊助商的叔叔走進總部，悄悄說：「這盒高級禮盒裡面有一疊紅包，只要請你們在巷口發給每戶 500 元，叫大家投給你！」你該怎麼做？',
    choices: [
      {
        id: 'bribe-refuse',
        label: '嚴正拒絕！「買票是違法的賄選行為，我們要乾淨選舉！」',
        feedback: '太棒了！你守住了民主底線，消息傳開後市民對你信任度大增！',
        delta: { family: 5, youth: 6, elder: 4, integrity: 12 },
        unlockEncyclopediaId: 'antibuy',
      },
      {
        id: 'bribe-accept',
        label: '收下來幫忙發，想說這樣票數會變多…',
        feedback: '糟糕！被路過正義的市民拍到檢舉，引發賄選風波，誠信度重挫！',
        delta: { family: -10, youth: -10, elder: -8, integrity: -25, money: 5000 },
        unlockEncyclopediaId: 'antibuy',
      },
    ],
  },
  {
    id: 'evt-fakenews',
    title: '網路流傳假消息！',
    badge: '媒體識讀',
    description:
      '社群群組突然瘋傳一張假照片，說「某號候選人當選後要把公園溜滑梯全部拆掉改建停車場」！其實完全沒這回事，你會怎麼處理？',
    choices: [
      {
        id: 'fake-clarify',
        label: '立刻拿出選舉公報白紙黑字澄清，並提醒大家先查證再轉傳！',
        feedback: '理性冷靜的澄清獲得青年與家長一致好評！',
        delta: { youth: 7, family: 5, integrity: 6 },
        unlockEncyclopediaId: 'fakenews',
      },
      {
        id: 'fake-rumor',
        label: '生氣地也編一個對手的假消息反擊回去！',
        feedback: '以假亂假讓選民覺得很失望，誠信度下降了。',
        delta: { youth: -6, family: -5, integrity: -12 },
        unlockEncyclopediaId: 'fakenews',
      },
    ],
  },
  {
    id: 'evt-rain',
    title: '臺灣經典「午後雷陣雨」',
    badge: '突發天氣',
    description:
      '原本安排好在公園發傳單，天空突然下起嘩啦啦的午後大雷雨！志工夥伴都淋濕了。',
    choices: [
      {
        id: 'rain-live',
        label: '立刻改在總部開網路直播聊天室，和市民線上互動！',
        feedback: '好多上班族與學生在線上留言提問，人氣反而上升！',
        delta: { youth: 8, energy: 5 },
      },
      {
        id: 'rain-stay',
        label: '撐傘繼續在街頭淋雨站崗，展現毅力。',
        feedback: '雖然很努力，但大家體力消耗了不少。',
        delta: { elder: 4, energy: -10 },
      },
    ],
  },
  {
    id: 'evt-posters',
    title: '競選布條與環保問題',
    badge: '愛護市容',
    description:
      '團隊問你要不要把幾百面塑膠競選旗幟綁滿全城每一根電線桿，讓大家天天看到你的名字？',
    choices: [
      {
        id: 'post-eco',
        label: '只在合法公告欄張貼，改用可重複使用的布質看板！',
        feedback: '市容乾淨又環保，受到親子與年輕族群讚賞！',
        delta: { youth: 6, family: 5, integrity: 4 },
      },
      {
        id: 'post-spam',
        label: '綁滿整條街！越多越好，不怕被風吹掉！',
        feedback: '街景變得很雜亂，還接到市民打來抱怨影響行車視線。',
        delta: { youth: -5, money: -2000, integrity: -4 },
      },
    ],
  },
  {
    id: 'evt-donate',
    title: '熱心鄰居的小額贊助',
    badge: '政治獻金',
    description:
      '巷口文具店阿姨很支持你的政見，拿了 3,000 元說要贊助你買文宣品，並願意簽名留下收據。',
    choices: [
      {
        id: 'don-record',
        label: '感謝阿姨！依法開立正式收據並公開記帳明細。',
        feedback: '透明公開的競選經費管理，讓團隊更有力量繼續衝刺！',
        delta: { money: 3000, integrity: 4, elder: 3 },
      },
    ],
  },
];

export const ENCYCLOPEDIA_ENTRIES: EncyclopediaEntry[] = [
  {
    id: 'draw',
    title: '號次抽籤與競選彩帶',
    icon: '🎟️',
    summary: '候選人身上掛的 1 號、2 號是怎麼來的？',
    detail:
      '在臺灣，每位合格登記的候選人都要公開抽籤決定「候選人號次」，這樣選票上的順序才公平！印製在看板與彩帶上的號碼，就是為了讓選民在投票時不會蓋錯人喔。',
  },
  {
    id: 'bulletin',
    title: '選舉公報',
    icon: '📰',
    summary: '投票前送到家裡信箱的重要大紙張！',
    detail:
      '由選委會印製發送給每一戶人家，上面會印出每位候選人的照片、號次、學經歷和政見。投票前先和家人一起閱讀選舉公報，就能看清楚誰的計畫最務實！',
  },
  {
    id: 'tissue',
    title: '文宣小物（面紙包）',
    icon: '🧻',
    summary: '為什麼市場拜票發面紙可以，發紅包卻不行？',
    detail:
      '在臺灣，發放價值很低（通常規定新臺幣 30 元以下）的小面紙、扇子或原子筆屬於合法宣傳文宣；但若送昂貴禮品或現金，就會觸犯「賄選罪」！',
  },
  {
    id: 'antibuy',
    title: '反賄選（拒絕買票）',
    icon: '🚫',
    summary: '選票不能用錢買，也不能用禮物換！',
    detail:
      '如果有人給你錢、免費旅遊或高級禮盒要求你投給特定候選人，這就是違法的「賄選」。民主社會靠的是理念與服務，不是金錢！發現賄選可以撥打反賄選檢舉專線。',
  },
  {
    id: 'fakenews',
    title: '媒體識讀（查證假消息）',
    icon: '🔍',
    summary: '看到網路上驚人的選舉傳言，先等一下！',
    detail:
      '選舉期間常出現真假難辨的圖卡或謠言。看到誇張消息時，要先看看消息來源是哪裡、有沒有官方公告或多家可靠新聞證實，不要馬上轉傳喔！',
  },
  {
    id: 'eve',
    title: '選前之夜與投票日規定',
    icon: '🌙',
    summary: '為什麼投票當天手機不能傳拉票訊息？',
    detail:
      '投票前一晚通常會舉辦熱鬧的「選前之夜」造勢晚會，但依法最晚必須在晚上 10 點結束。到了投票日當天凌晨 0 點起，所有人都不能再拉票、發傳單或在網路貼助選圖，讓選民冷靜思考做決定！',
  },
  {
    id: 'secretvote',
    title: '秘密投票與有效票',
    icon: '🗳️',
    summary: '為什麼投票一定要拉上遮屏布簾？',
    detail:
      '「秘密投票」保障你投給誰只有自己知道，不會受到壓力威脅。必須使用選委會準備的「投票專用印章」蓋在候選人框框內；蓋到兩個人、塗寫名字或蓋在格子外都會變成「無效票」喔！',
  },
  {
    id: 'counting',
    title: '公開唱票與民主風度',
    icon: '📣',
    summary: '「1 號一票！2 號一票！」大聲唸出來才公平！',
    detail:
      '開票時，工作人員必須把每張選票高舉展示並大聲唱票，開放民眾在旁觀看監票，確保結果公開透明。選舉有輸有贏，當選的人要認真服務，落選的人也要展現風度祝福並繼續監督市政！',
  },
];
