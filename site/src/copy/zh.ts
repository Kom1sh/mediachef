// Тексты локали «zh» (упрощённый китайский). Структура зеркальна остальным.
import { FACTS } from "../facts";

export const ui = {
  title: "离线视频音频转换器，带语音转文字 — MediaChef",
  description:
    "面向 macOS、Windows 和 Linux 的免费开源应用：在自己的电脑上转换视频和音频，并用 Whisper 把语音转成文字。无需上传、没有体积上限、不用订阅。",
  nav: { recipes: "配方", transcribe: "语音转文字", privacy: "离线", faq: "常见问题" },
  skipToContent: "跳到正文",
  heroTitle1: "任何文件，转成任何格式。",
  heroTitle2: "语音，转成文字。",
  heroAccent: "全部在你的电脑上完成。",
  heroSub:
    "MediaChef 是一款免费应用，它把 FFmpeg 和 Whisper 变成一张张配方卡：转换视频和音频、从片段中提取声音、把录音转成文字——离线运行，在你自己的机器上，不向任何地方上传。",
  trust: [
    `版本 ${FACTS.version}`,
    `内置 ${FACTS.recipeCount} 个配方`,
    `${FACTS.modelCount} 个 Whisper 模型`,
    "macOS · Windows · Linux",
    "开源 · GPL-3.0",
  ],
  ctaMac: "下载 macOS 版",
  ctaWin: "下载 Windows 版",
  ctaLinux: "下载 Linux 版",
  ctaNote: "免费且开源——",
  ctaNoteLink: "在 GitHub 上查看代码",
  howTitle: "它是怎么工作的",
  steps: [
    { n: "1", h: "放入文件", p: "把视频或录音拖进来。MediaChef 会读取文件内容，只显示与之匹配的配方。" },
    { n: "2", h: "选择配方", p: "每个操作都是一张简单的卡片：「提取音频为 MP3」「为视频生成 SRT 字幕」「压缩视频」。默认参数已经调好，预览会显示确切的 FFmpeg 命令。" },
    { n: "3", h: "取走结果", p: "文件会出现在原文件旁边——或你指定的文件夹里。队列显示进度、剩余时间和结果所在的位置。" },
  ],
  shotAlt:
    "MediaChef 主界面：侧边栏包含转换、模型和设置，中间是文件投放区，右侧是任务队列。",
  shotCaption:
    "真实窗口，配色与你此刻阅读的主题一致。中间是文件投放区，右侧是队列，引擎已经内置其中。",
  outTitle: "装好就能做的事",
  outLead:
    `应用内置 ${FACTS.recipeCount} 个配方。每一个都是参数已经填好的真实 FFmpeg 或 Whisper 任务，结果按 {文件名}.{做了什么}.{扩展名} 写在你的文件旁边。`,
  outHead: ["方向", "应用中的配方", "你会得到"],
  outRows: [
    ["视频 → 音频", "提取音频为 MP3", "<code>clip.audio.mp3</code>，128、192 或 320 kbps"],
    ["视频 → 字幕", "为视频生成 SRT 字幕", "<code>clip.subs.srt</code>，带时间轴"],
    ["音频 → 文字", "把音频转成文字", "<code>talk.transcript.txt</code>，纯文本"],
    ["任意语言 → 英文", "把语音翻译成英文文字", "<code>talk.english.txt</code>，一次完成"],
    ["MP4 → MKV", "把 MP4 转成 MKV", "重新封装而非重新编码——几秒钟，无损"],
    ["视频 → 更小", "压缩视频（质量预设）", "H.264，CRF 23、28 或 33"],
    ["视频 → GIF", "视频转 GIF", "10–24 fps，宽度 320–640"],
    ["其他一切", "自定义 FFmpeg 命令", "你自己的参数，附命令预览"],
  ],
  modelsTitle: "Whisper 模型",
  modelsLead:
    "语音转文字基于 whisper.cpp 与 OpenAI 的 Whisper 模型。你在「模型」界面下载一次模型，之后断网也能用。模型越大，文字越准，耗时也越长。",
  modelsHead: ["模型", "下载体积", "适合什么"],
  modelSizes: {
    tiny: "78 MB",
    base: "148 MB",
    small: "488 MB",
    "large-v3-turbo": "1.62 GB",
  },
  modelNotes: {
    tiny: "最快，质量粗糙。用极短的时间给清晰语音出一份草稿。",
    base: "速度快，质量尚可。足够在录音里找到你需要的那一段。",
    small: "推荐的平衡点——所有语音转文字配方的默认值。",
    "large-v3-turbo": "质量最好，针对 Apple Silicon 优化。适合准备发布的文字。",
  },
  defaultTag: "默认",
  recipesTitle: "用配方代替命令",
  recipesLead:
    "FFmpeg 几乎什么都能做——只是用终端的语言。MediaChef 负责翻译：你挑要做什么，参数已经设好。预览会显示真实命令，顺带就学会了。",
  recipes: [
    { tile: "tile-ochre", h: "提取音频为 MP3", p: "把任意视频里的声音轨取出来。" },
    { tile: "tile-green", h: "生成 SRT 字幕", p: "Whisper 听完后写出一个 SRT 文件。" },
    { tile: "tile-green", h: "压缩视频", p: "把片段压到聊天软件能接受的体积。" },
    { tile: "tile-purple", h: "视频转 GIF", p: "清晰的循环 GIF，10 到 24 fps。" },
    { tile: "tile-green", h: "把音频转成文字", p: "会议录音或语音消息变成纯文本。" },
    { tile: "tile-blue", h: "把语音翻译成英文", p: "Whisper 一次完成转写和翻译。" },
    { tile: "tile-blue", h: "把 MP4 转成 MKV", p: "重新封装，不重新编码——瞬间完成。" },
    { tile: "tile-red", h: "去掉视频里的声音", p: "删除全部音轨，只保留画面。" },
    { tile: "tile-purple", h: "裁剪视频", p: "剪出一段而不重新编码——瞬间完成。" },
    { tile: "tile-blue", h: "语音输入", p: "按住按键说话——文字出现在光标所在的位置。" },
  ],
  trTitle: "不离开自己的电脑，把音频转成文字",
  trBullets: [
    { h: "Whisper 在本地运行。", p: "OpenAI 的语音模型通过 whisper.cpp 在你自己的处理器上执行——录音从不离开这台机器。" },
    { h: "模型在应用内下载。", p: "从 78 MB 的 tiny 到 1.62 GB 的 large-v3-turbo——在「模型」界面按任务挑选。" },
    { h: "文字或字幕。", p: "纯 TXT、带时间轴的 SRT 和 VTT，或带每段起止时间的 JSON，供你的工具使用。" },
    { h: "结果如实。", p: "如果文件里没有语音，MediaChef 会直说「未检测到语音」——绝不会交出一个打着绿勾的空文件。" },
  ],
  recipesLink: "完整指南：把 MP4 转成 MP3 →",
  catalogLink: `全部 ${FACTS.recipeCount} 个菜谱，按类别 →`,
  trLink: "完整指南：把音频转成文字 →",
  privTitle: "你的文件哪儿也不去",
  privLead:
    "在线转换器要你把文件上传到别人的服务器、排队等待，还要相信对方的保留政策。MediaChef 在你的处理器上干活：一 GB 的录屏和一段私密会议录音，处理方式完全一样——关掉 Wi-Fi 也照样跑。",
  privChips: ["不上传", "无体积上限", "不用订阅"],
  ossTitle: "开源，引擎随包附带",
  ossLead:
    "GPL-3.0 许可，全部开发历史在 GitHub 上公开。从 0.4.0 起，每个下载都自带引擎——不用往 PATH 里装东西，也没有要配置的。",
  engineRows: [
    { k: `FFmpeg ${FACTS.ffmpeg}`, v: "转换 · GPL v3" },
    { k: `whisper.cpp ${FACTS.whisper}`, v: "语音识别 · MIT" },
    { k: "macOS · Windows · Linux", v: "dmg 约 66 MB · 安装包约 82 MB · AppImage 约 181 MB · deb 约 118 MB" },
  ],
  ossNotice: "所有内置组件的确切版本与许可 — NOTICE.md",
  faqTitle: "常见问题",
  faq: [
    { q: "真的免费吗？", a: "是的。MediaChef 采用 GPL-3.0 开源许可——不用注册、没有试用期、没有水印。转换器和语音转文字就是应用的全部，代码在 GitHub 上公开。" },
    { q: "支持哪些格式？", a: "FFmpeg 能读的都支持：MP4、MKV、MOV、WebM、AVI、TS、MP3、WAV、FLAC、M4A、OGG 以及其他几十种。MediaChef 用 ffprobe 检查文件本身，而不是相信扩展名，所以你看到的配方都是真正合适的。" },
    { q: "我的文件会上传到哪里？", a: "哪里也不会。转换和语音转文字完全在你的电脑上运行。MediaChef 唯一会下载的东西是 Whisper 模型——一次，在「模型」界面。" },
    { q: "语音转文字有多准？", a: "它通过 whisper.cpp v1.7.6 使用 OpenAI 的 Whisper 模型。准确度取决于你选的模型：tiny 立刻出结果但比较粗糙，small 是均衡的默认值，large-v3-turbo 在语音清晰时接近人工水平。语言会自动识别。" },
    { q: "离线能用吗？", a: "能。FFmpeg 和 Whisper 都在下载包内，所以从第一次启动起转换就能离线运行；只要下载过一次模型，语音转文字同样离线可用。" },
    { q: "为什么不直接用在线转换器？", a: "如果只是一个小的公开文件，在线转换器完全够用。但私密录音、几 GB 的视频、批量处理，以及任何受保密协议约束的内容，都更适合在本地做：不用等上传、没有体积上限，也不会有东西留在别人的硬盘上。" },
  ],
  finalTitle: "让主厨来打理你的媒体文件",
  finalSub: `免费、开源、支持 ${FACTS.platformCount} 个平台。版本 ${FACTS.version}。`,
  betaNote:
    "MediaChef 还很年轻：安装包尚未由 Apple 或 Microsoft 签名，因此首次启动会要求确认——每个下载包里都附有纯文本说明。",
  contactNote:
    "有问题，或者少了什么？给我们写信：",
  // Форма обратной связи. Отдельным блоком, а не россыпью ключей: у неё
  // своя страница, и держать её строки вместе — единственный способ не
  // потерять половину при добавлении языка.
  fb: {
    title: "联系我们 — MediaChef",
    description: "告诉我们哪里坏了或者缺什么。表单在浏览器里就能用，不需要邮件客户端。",
    h1: "告诉我们哪里出了问题",
    crumb: "联系我们",
    lead: "这里收到的每一条我们都会读，回复你的是真人。如果有什么在你这里没能用起来，写到这里就是你能做的最有用的事——没有消息，我们根本不会知道。",
    kindLabel: "关于什么",
    kindBug: "有东西坏了",
    kindIdea: "我有个建议",
    messageLabel: "消息",
    messagePlaceholder: "你当时在做什么，实际发生了什么。写得越具体，我们找到原因越快。",
    contactLabel: "回复到哪里",
    contactHint: "可不填。不留地址我们也会读，但没法回复你。",
    send: "发送",
    privacy: "我们只保存你写的内容，以及应用打开本表单时带上的版本和系统。这里不记录 IP 地址、浏览器和位置。",
    mailAlt: "更习惯发邮件？请写到",
    thanks: "谢谢——消息已收到。",
    thanksBody: "我们会读。如果你留了地址，我们会回复到那里。",
  },
  footRights: "© 2026 mediachef.app · GPL-3.0",
  footTagline: "一间开源的媒体厨房。",
  // Подпись автора перед именем-ссылкой: подвал и блок «Открытый код».
  footAuthor: "作者：",
  consent: {
    label: "Cookie 同意",
    settings: "Cookie 设置",
    noticeText: "我们用 Yandex Metrica 和 Google Analytics 统计访问、点击和下载，它们会使用 Cookie。你可以关闭它们，网站照常可用。MediaChef 应用本身不收集任何数据。",
    ok: "好的",
    off: "关闭",
  },
  tocLabel: "本页内容",
  breadcrumbHome: "首页",
  alsoLabel: "接着读",
  footNavLabel: "项目链接",

  menu: {
    navLabel: "站点",
    menu: "菜单",
    features: "功能",
    guides: "指南",
    download: "下载",
    faq: "常见问题",
    gConvert: "转换",
    gTranscribe: "语音转文字",
    gTrust: "隐私与代码",
    gMac: "macOS",
    gWin: "Windows",
    gLinux: "Linux",
    allFiles: "全部文件与版本说明",
    footProduct: "产品",
    footGuides: "指南",
    footDownload: "下载",
    footContacts: "联系方式",
    footBlurb: `面向 macOS、Windows 和 Linux 的免费媒体厨房。FFmpeg ${FACTS.ffmpeg} 和 whisper.cpp ${FACTS.whisper} 都在下载包内——不需要另外安装任何东西。`,
    releases: "全部版本",
    langLabel: "语言",
    // Подпись на схеме окна приложения в hero.
    dropHere: "把文件拖到这里",
    dlWin: "Windows · 安装包",
    nApple: "Apple Silicon",
    nZip: "Apple Silicon，免安装",
    nWin: "64 位",
    nAppimage: "x86_64，直接运行",
    nDeb: "x86_64，适用于 Debian 和 Ubuntu",
    sHow: "它是怎么工作的",
    sRecipes: "配方",
    sOut: "装好就能做的事",
    sTranscribe: "语音转文字",
    sModels: "Whisper 模型",
    sPrivacy: "离线且私密",
    sOss: "开源",
    sFaq: "常见问题",
    pMp3: "MP4 转 MP3",
    pTranscribe: "音频转文字",
  },
};

export const landings = {
  mp3: {
    title: "免费离线把 MP4 转成 MP3 — MediaChef",
    description:
      "在自己的电脑上从 MP4 里提取音频并保存为 MP3：不用上传、没有体积上限、没有水印。面向 macOS、Windows 和 Linux 的免费开源应用。",
    h1: "把 MP4 转成 MP3 — 免费、离线、在你的电脑上",
    crumb: "MP4 转 MP3",
    lead:
      "把带音轨的 MP4 拖入 MediaChef，选择「提取音频为 MP3」，先试 192 kbps，再点击「加入队列」。完成后从队列打开 clip.audio.mp3。原视频会保留，音频在本机处理。",
    sections: { how: "how", table: "bitrate", why: "offline", faq: "faq" },
    toc: ["怎么把 MP4 转成 MP3", "该选哪个码率", "为什么在自己的电脑上转", "常见问题"],
    stepsTitle: "怎么把 MP4 转成 MP3",
    steps: [
      { h: "下载 MediaChef", p: "macOS、Windows 或 Linux 各一个文件。FFmpeg 已经在里面——不用另外安装，也不用往 PATH 里加东西。" },
      { h: "把 MP4 放进投放区", p: "MediaChef 用 ffprobe 读取文件，只保留合适的配方。带音轨的视频会立刻出现 MP3 卡片。" },
      { h: "选择「提取音频为 MP3」", p: "先试 192 kbps。文件大小更重要时可选 128，想减少压缩时可选 320。后续编辑或存档请保留原文件。" },
      { h: "点击「加入队列」", p: "处理完成后，在队列中打开 clip.audio.mp3。队列会显示保存路径。" },
    ],
    shotAlt:
      "MediaChef 准备把 MP4 转成 MP3：投放区正等待视频文件，右侧是任务队列。",
    shotCaption: "MP4 放进去的地方。MediaChef 读完文件后，配方就会出现。",
    tableTitle: "该选哪个码率",
    tableLead:
      "这个配方提供三种码率。下表的体积按一小时音频计算——这是从码率直接算出来的，所以两小时的录音就是两倍。",
    tableHead: ["码率", "一小时音频", "什么时候选它"],
    tableRows: [
      ["128 kbps", "≈ 58 MB", "适合更看重文件大小的语音。"],
      ["192 kbps", "≈ 86 MB", "默认值。你真的会听的音乐，以及任何拿不准的情况。"],
      ["320 kbps", "≈ 144 MB", "需要 MP3 时可减少压缩。存档请保留源文件。"],
    ],
    tableNote:
      "不只是 MP4：只要文件里有音轨，同一个配方也会出现在 MKV、MOV、WebM、AVI、TS 以及 FFmpeg 能读的其他格式上。",
    whyTitle: "为什么在自己的电脑上转",
    whyBullets: [
      { h: "什么都不上传。", p: "录下来的通话或还没发布的剪辑留在你的硬盘上。不存在需要你相信其保留政策的服务器副本。" },
      { h: "没有体积上限。", p: "在线转换器在 100 MB 到 2 GB 之间就停下并让你排队。四 GB 的录屏和四 MB 的片段转起来是一样的。" },
      { h: "对真实文件更快。", p: "提取一条已经存在的音轨很快。慢的是先把视频传上去——而在本地根本没有这一步。" },
      { h: "免费，不用注册。", p: "GPL-3.0 开源：不注册、无试用、无水印、单个文件没有限制。" },
      { h: "成批处理，而不是一个一个来。", p: "把所有片段一次放进去；队列会逐个处理，并告诉你每个 MP3 落在哪里。" },
    ],
    faqTitle: "常见问题",
    faq: [
      { q: "MP4 转 MP3 会损失质量吗？", a: "MP3 重新编码有损。日常聆听可先试 192 kbps。存档或后续编辑时请保留源文件。" },
      { q: "最大能转多大的文件？", a: "MediaChef 不设上限——上限是你的磁盘剩余空间，应用会在开始前检查。时长也不影响：三小时的录音只是队列里的一个任务。" },
      { q: "没有网络能用吗？", a: "完全可以。FFmpeg 就在下载包内，转换过程从不接触网络。只有语音转文字需要一次性下载模型。" },
      { q: "能一次转好几个视频吗？", a: "可以。把它们全部放进投放区，加上配方，队列就会逐个执行，每个都有进度和剩余时间。" },
      { q: "有水印或付费版吗？", a: "没有。MediaChef 是 GPL-3.0 开源软件，完全没有付费版，除了你要求的转换之外不会动你的音频。" },
      { q: "把 MP4 转为 MP3 之后，原来的视频还在吗？", a: "还在。MediaChef 读取视频后会在旁边写一个新的 MP3 文件，原来的 MP4 不会被覆盖、改名或删除，所以同一个文件想转成音频多少次都可以。也不会上传任何东西，整个过程无需联网。" },
    ],
    ctaTitle: "把那段视频里的 MP3 取出来",
    ctaSub: `MediaChef ${FACTS.version} — 免费、开源，macOS · Windows · Linux。`,
    also: [
      { page: "catalog", label: "完整的菜谱目录，按类别排列" },
      { page: "transcribe", label: "把音频转成文字 — 离线，用 Whisper" },
      { page: "home", label: `全部 ${FACTS.recipeCount} 个配方与 MediaChef 的工作方式` },
    ],
  },
  transcribe: {
    title: "用 Whisper 离线把音频转成文字 — MediaChef",
    description:
      "在自己的电脑上用 Whisper 把录音变成文字：TXT、SRT、VTT 或 JSON。不用上传、不按分钟计费、没有时长限制。面向 macOS、Windows 和 Linux 的免费应用。",
    h1: "把音频转成文字 — 离线，在你自己的电脑上",
    crumb: "音频转文字",
    lead:
      "先在「模型」中下载一个 Whisper 模型。把音频或视频拖入 MediaChef，选择「把音频转成文字」并点击「加入队列」生成纯文本 TXT。需要时间戳时，选择 SRT、WebVTT 或 JSON 菜谱。录音在本机处理。",
    sections: { how: "how", table: "models", why: "offline", faq: "faq" },
    toc: ["怎么转写一段录音", "该选哪个 Whisper 模型", "为什么在自己的电脑上转写", "常见问题"],
    outLabel: "TXT 转录示例",
    outSample: "大家好，我们开始吧……\n第一项：本季度的计划。\n有三种方案，我把表格调出来。",
    outNote: "TXT 只包含纯文本。需要时间戳时，选择 SRT、WebVTT 或 JSON。",
    stepsTitle: "怎么转写一段录音",
    steps: [
      { h: "下载 MediaChef", p: "macOS、Windows 或 Linux 各一个文件。whisper.cpp v1.7.6 已经在下载包内；只有模型是单独下载的。" },
      { h: "选一个 Whisper 模型", p: "打开「模型」下载一个——small（488 MB）是均衡的默认选择。下载一次之后，断网也能转写。" },
      { h: "放入录音或视频", p: "音频和视频都行：MediaChef 会自己从视频里取出声音，所以会议录音和 MP4 走的是同一条路。" },
      { h: "选择你要的输出", p: "要 TXT 就用「把音频转成文字」，要带时间轴的字幕就用「把音频转成 SRT 字幕」或「把音频转成 WebVTT」，给工具用就选「把音频转成带时间的 JSON」。" },
      { h: "点击「加入队列」", p: "队列会显示每个文件的保存路径。纯文本用 talk.transcript.txt。需要带时间的字幕时，打开相应任务生成的 .srt 或 .vtt。" },
    ],
    shotAlt:
      "转写前的 MediaChef：录音的投放区，侧边栏里是「模型」，Whisper 模型从那里下载。",
    shotCaption: "模型放在侧边栏里——下载一次，之后就离线转写。",
    tableTitle: "该选哪个 Whisper 模型",
    tableLead:
      "先试 small。若文本难以阅读，用同一小段录音比较模型。选择取决于录音和语言。",
    tableHead: ["模型", "下载体积", "什么时候选它"],
    tableRows: [
      ["tiny", "78 MB", "对清晰语音做第一遍，或者你只需要找到某个话题从哪里开始。"],
      ["base", "148 MB", "给自己看的笔记：反正你都会再扫一遍并修改的可读文字。"],
      ["small", "488 MB", "所有转写配方的默认值，也是多数人最后留下的那个。访谈、会议、讲座。"],
      ["large-v3-turbo", "1.62 GB", "要给别人看的文字：你会发布的字幕、你会引用的原话。针对 Apple Silicon 优化。"],
    ],
    tableNote:
      "语言会自动识别，你也可以固定它。另有两个配方能把任意语言在同一遍里翻译成英文——输出文字或带时间轴的字幕。",
    whyTitle: "为什么在自己的电脑上转写",
    whyBullets: [
      { h: "机密音频依然机密。", p: "访谈、诊疗记录、法律通话，以及任何受保密协议约束的内容：读取文件的只是你自己机器上的一个进程，除此之外没有别的。" },
      { h: "不按分钟计费。", p: "云端转写按分钟收费。在本地，第十个小时的音频和第一个小时一样：不要钱。" },
      { h: "没有时长和体积限制。", p: "四小时的录音就是队列里的一个任务，既不是付费档位，也不用把文件切开将就。" },
      { h: "完全不需要网络。", p: "模型落到硬盘上之后，转写就是离线的：在飞机上、在实验室里、在与网络隔离的机器上都行。" },
    ],
    faqTitle: "常见问题",
    faq: [
      { q: "Whisper 转写有多准？", a: "准确率取决于录音、语言和模型。先试 small，必要时比较其他模型。发布前核对人名、数字和术语。" },
      { q: "支持哪些语言？", a: "Whisper 覆盖约一百种语言并会自行识别语种；如果识别错了，你也可以手动固定。有两个配方能把其中任意一种语言的语音一遍翻译成英文，输出文字或 SRT 字幕。 翻译成英语时先试 small。large-v3-turbo 用于转录，没有接受翻译训练。" },
      { q: "转写结果有哪些格式？", a: "纯文本用 TXT，给播放器和剪辑软件用的是带时间轴的 SRT 和 VTT，给脚本和工具用的是带每段起止时间的 JSON。 每个任务保存所选菜谱的格式。需要另一种格式时，请另建一个任务。" },
      { q: "需要联网吗？", a: "需要一次，在「模型」界面下载一个 Whisper 模型——按你选的不同，从 78 MB 到 1.62 GB。之后转写完全离线运行。" },
      { q: "如果录音里没有语音怎么办？", a: "MediaChef 会报告「未检测到语音」，而不是写出一个空文件再给任务打上绿勾。静音、没有人声的音乐、以及选错的文件，结局同样如实。" },
      { q: "可以把视频转为文字吗，还是只能音频？", a: "视频一样可以。MediaChef 会直接从文件里提取声音，所以 MP4、MKV、MOV 都能直接转文字，还有一个单独的菜谱「从视频里取出文字」。不必先把视频转换成音频。" },
    ],
    ctaTitle: "把那段录音变成文字",
    ctaSub: `MediaChef ${FACTS.version} — Whisper 本地运行，免费且开源。`,
    also: [
      { page: "catalog", label: "完整的菜谱目录，按类别排列" },
      { page: "mp3", label: "把 MP4 转成 MP3 — 免费且离线" },
      { page: "home", label: `全部 ${FACTS.recipeCount} 个配方与 MediaChef 的工作方式` },
    ],
  },
};

/** Каталог рецептов: /<locale>/<slug>/. Названия рецептов, описания и алиасы
 *  берутся из recipes/*.yaml — здесь только обвязка страницы. */
export const catalog = {
  title: `MediaChef 的全部 ${FACTS.recipeCount} 个菜谱 — 视频、音频与转写`,
  description: "MediaChef 自带的全部菜谱：转换视频和音频、压缩、剪切、改尺寸、提取声音、做 GIF、用 Whisper 把语音转成文字。免费、开源，在 macOS、Windows 和 Linux 上无需联网即可运行。",
  h1: `全部 ${FACTS.recipeCount} 个菜谱`,
  crumb: "菜谱",
  lead: "MediaChef 不要求你去背命令行参数。每件事都是一张卡片：把文件拖进来，选卡片，按开始。这里是随程序一起发布的完整目录——每个菜谱接受什么、给回什么，以及在应用的搜索框里输入什么可以找到它。",
  // Разделы страницы. Категории из YAML сведены в них по смыслу
  // результата — см. BUCKET в recipes.ts.
  sections: {
    speech: "语音、文字与字幕",
    video: "视频",
    audio: "音频",
    advanced: "高级",
  },
  // Названия категорий совпадают с теми, что человек увидит в самом приложении.
  cats: {
    "extract": "提取",
    "transcribe": "语音转文字",
    "convert-video": "转换视频",
    "convert-audio": "转换音频",
    "compress": "压缩",
    "cut": "剪切",
    "geometry": "尺寸",
    "gif": "GIF",
    "audio-in-video": "视频里的声音",
    "advanced": "高级",
  },
  accepts: "接受",
  produces: "给回",
  settings: "设置",
  searchAs: "也可以这样搜到",
  types: { video: "视频", audio: "音频", any: "任意文件" },
  noParams: "无需设置。",
  ctaTitle: "把整套拿走",
  ctaSub: `MediaChef ${FACTS.version} — 免费、开源，macOS · Windows · Linux。`,
  also: [
    { page: "mp3", label: "把 MP4 转成 MP3 — 免费且离线" },
    { page: "transcribe", label: "把音频转成文字 — 离线，用 Whisper" },
  ],
};

export default { ui, landings, catalog };
