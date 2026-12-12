# 瞬劇魔法師

由一個構想，到完整短劇——在你的工作檯上完成。

Language: [English](README.md) · 中文

| | |
|---|---|
| **公司** | [YSK Limited](https://ysk.hk/) |
| **網站** | [https://ysk.hk/](https://ysk.hk/) |
| **產品** | [https://ysk.hk/products/instant-drama](https://ysk.hk/products/instant-drama) |
| **聯絡** | [email@ysk.hk](mailto:email@ysk.hk) |
| **版本** | 2.2.0 |
| **授權** | MIT |

<p align="center">
  <a href="#安裝與啟動"><img src="https://img.shields.io/badge/桌面-Linux%20%7C%20Windows%20%7C%20macOS-1f6feb?style=flat-square" alt="桌面"></a>
  <a href="#命令列-cliidm"><img src="https://img.shields.io/badge/命令列-195%20channels-238636?style=flat-square" alt="命令列"></a>
  <a href="#多語系"><img src="https://img.shields.io/badge/介面-10%20種語言-6e40c9?style=flat-square" alt="語言"></a>
  <img src="https://img.shields.io/badge/授權-MIT-8b949e?style=flat-square" alt="MIT">
</p>

鎖定角色面貌，為每一段分鏡出圖。同一套故事可以走三條路：**時間軸** 出 6／10 秒片段、**漫畫書** 出完整頁（頁面仍可再出片），或 **劇照檯** 做封面、劇照、宣傳圖與主角大頭。

<p align="center">
  <img src="./src/assets/screen/22.png" alt="分鏡故事板 Studio Pro —— 成片就緒度 Bento 面板、Kodak 2383 色彩基因卡、黃金三秒張力曲線與光學鏡頭分鏡卡" width="100%">
</p>
<p align="center"><em>分鏡故事板（`v2.1.0`）——成片就緒度 Bento 面板、電影級 LUT 色彩基因色票、黃金三秒張力流光曲線與光學鏡頭分鏡卡。</em></p>

<p align="center">
  <img src="./src/assets/screen/7.png" alt="時間軸流程——角色聖經、場景與道具同一張圖" width="100%">
</p>
<p align="center"><em>時間軸流程——角色聖經、場景、道具同一張流程圖；下面仍是片段軌道。</em></p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="./src/assets/screen/10.png" alt="漫畫成圖頁：完成頁與兩套出片方案" width="100%">
      <p align="center"><em>漫畫——鎖定印刷頁成圖，再選本頁動畫或短劇分鏡。</em></p>
    </td>
    <td width="50%" valign="top">
      <img src="./src/assets/screen/12.png" alt="劇照成圖：四種出圖方式與宣傳靜圖" width="100%">
      <p align="center"><em>劇照——封面、劇照、宣傳、大頭。四種出圖方式，然後是成圖。</em></p>
    </td>
  </tr>
</table>

| 桌面 | 遠控 | 命令列 |
|---|---|---|
| Linux · Windows · macOS（Electron） | 瀏覽器操作同一專案 | `instant-drama`——**195** 個 channel，與應用相同 |

- **三合一導演工作檯（`v2.1.0`）** — 自由切換 **分鏡網格（`/storyboard` 預設）**、**節點流程（`/timeline-v2`）** 與 **專業軌道（`/timeline`）**，內建 **`⌘K` 全局指令面板**、**`⌘J` AI 導演助手 Copilot**（一鍵拆解劇本與對話式批次改鏡）及 **Bento 故事就緒度總覽**  
- **Studio Pro 影視級暗房套件（`v2.1.0`）** — **光學攝影機與鏡頭參數艙**（`ARRI Alexa 35`／`35mm Kodak`／`Cooke 變形寬銀幕`、`16–85mm` 定焦、`f/1.4–f/11` 光圈 + SMPTE `24fps` 時碼）、**全螢幕動態分鏡試映室**（連 9:16 TikTok／Reels／Shorts 安全框模擬）、**8 款電影級 LUT 調色台與 35mm 菲林顆粒**（即時預覽 + FFmpeg 燒錄）、**黃金 3 秒張力曲線與純 PCM WAV 程序化音效合成**、**非破壞性多版本片庫（A/B 雙鏡同步對比）**，以及 **導演提案書與拍攝通告單 HTML/PDF 匯出器**  
- **雙 Ultra 訂閱零風險一鍵直連（`v2.2.0`）** — 主程序內建 `127.0.0.1` **Grok Ultra／SuperGrok** 一鍵 OAuth 與驗證碼直連橋接（徹底取代停更的 `gctoac`）、原生支援 **Hermes 本機訂閱 Proxy（`:8645`）**，以及 **Google AI Ultra** 每月免費額度三通道一鍵同步 ＋ **Google Antigravity（`agy`）** 導演 Skill 與 `⌘J` Subagent  
- **全方位多模型供應商生態** — 支援 **25** 款對話模型預設、**15** 款影像供應商、**14** 款影片供應商（Grok、Seedance、Sora 2、Veo 3.1、Kling、Runway Gen-4、Luma Ray 2、MiniMax 海螺、萬相 Wan 2.6、CogVideoX、SiliconFlow、fal.ai、ComfyUI 等），以及 **5** 大角色專屬聲線庫 TTS 引擎（系統語音、OpenAI、ElevenLabs、Fish Audio、MiniMax Speech-02）＋ **9:16 爆款動態字幕**  
- **身份鎖定** — 多角度角色聖經、戲服、場景、道具與動作板  
- **攝影集** — 場景／道具／動作靜圖相冊，再幻燈或 AI 短片（`characters:renderPhotoBook`）  
- **先寫章節** — 先寫正文，之後填角色／場景／道具時可勾選章節與劇情段落  
- **漫畫工作室** — 規則格或漫畫不規則格、9:16／1:1／16:9、本頁動畫或短劇分鏡、多版本本頁影片  
- **劇照檯** — 八種題材、四種出圖方式（全新／改圖／鎖臉重畫／延續上一張）、多版本靜圖、可設為故事封面  
- **畫面連續** — 上一段靜圖與片尾，餵給下一段  
- **先選材料** — 勾選靜圖與文字，優化導演詞，再出靜圖與影片  
- **你仍主控** — 配方選擇器、完成後作業系統通知、十種介面語言、系統提示詞十語正文  

---

## 目錄

1. [介面預覽](#介面預覽)
2. [功能總覽](#功能總覽)
3. [桌面應用詳解](#桌面應用詳解)
4. [推薦工作流](#推薦工作流)
5. [安裝與啟動](#安裝與啟動)
6. [命令列 CLI（instant-drama）](#命令列-cliidm)
7. [網頁遠控與自架](#網頁遠控與自架)
8. [AI 與媒體供應商](#ai-與媒體供應商)
9. [多語系](#多語系)
10. [資料目錄與備份](#資料目錄與備份)
11. [技術架構](#技術架構)
12. [文件索引](#文件索引)
13. [創作者](#-創作者)
14. [授權與聯絡](#授權與聯絡)

---

## 介面預覽

截圖來自實際應用（`src/assets/screen/`，v2.1.0）。上方主圖是 **分鏡故事板 Studio Pro**、**時間軸流程**、**漫畫** 與 **劇照** 四張核心工作檯。

### 1. 故事管理

封面、草稿狀態、角色／場景／道具／片段數量、搜尋、**匯出備份**／**匯入故事備份**。

![故事管理](./src/assets/screen/1.png)

### 2. 故事編輯 · 基本

封面、AI 填寫風格備註、標題、藝術風格，以及 **生成規則**（必須／禁止）。

![故事編輯基本](./src/assets/screen/2.png)

### 3. 故事章節

先寫正文。可用 AI 生成或潤飾章節；之後填庫時以章節為劇情來源。

![故事章節](./src/assets/screen/13.png)

### 4. 劇情段落

把章節拆成可拍短片。每段綁定角色、場景、道具與動作。

![劇情段落](./src/assets/screen/14.png)

### 5. 選角／場／道具

瀏覽全域庫，只把本故事用到的資產加入。

![選角場道具](./src/assets/screen/15.png)

### 6. 角色庫

全域角色：多圖卡片，按性別／風格／靈魂／語言篩選。

![角色庫](./src/assets/screen/3.png)

### 7. 角色聖經

身份、體型、戲服、細節靜圖，加上書面檔案與生成規則。

![角色聖經](./src/assets/screen/4.png)

### 8. 角色參考圖方案

三格聖經、面容鎖定、戲服板——先選方案再出圖。

![角色參考圖方案](./src/assets/screen/19.png)

### 9. 戲服試穿

選穿着角色、體型底圖與姿勢。成圖會寫入戲服庫與角色庫。

![戲服試穿](./src/assets/screen/16.png)

### 10. 場景板圖

建立鏡頭、主視覺、室內、天氣——同一場景可換氛圍。

![場景板圖](./src/assets/screen/17.png)

### 11. 道具靜圖

主視覺、四分之三、細節、材質、比例。

![道具靜圖](./src/assets/screen/18.png)

### 12. 漫畫 · 排板

規則格與不規則漫畫格。開本（9:16／1:1／16:9）跟模板走。

![漫畫排板模板](./src/assets/screen/9.png)

### 13. 漫畫 · 成圖

兩套出片方案：按印刷頁做動畫，或當短劇分鏡拍。

![漫畫成圖與出片方案](./src/assets/screen/10.png)

### 14. 劇照 · 選題材

封面、海報、劇照、宣傳、社交、大頭、半身、群像。

![劇照題材與開本](./src/assets/screen/11.png)

### 15. 劇照 · 出圖方式

全新生成、用此圖改、鎖定面貌重畫、延續上一張。一鍵可設為故事封面。

![劇照出圖方式](./src/assets/screen/12.png)

### 16. MediaGen · 準備出片

上一段靜圖、本段靜圖、角色、場景，再以文字鎖定連續。

![MediaGen 出片準備](./src/assets/screen/8.png)

### 17. 時間軸軌道

吸附、6／10 秒片段、綁定資產、段落劇本、單段生成。

![時間軸軌道](./src/assets/screen/5.png)

### 18. 時間軸流程

同一套段落畫成圖：角色 → 場景 → 道具 → 動作，下面仍是軌道。

![時間軸流程](./src/assets/screen/7.png)

### 19. 進階預備

鎖定演員 → 分鏡靜圖 → 出片。連續鎖定，單格精修。

![進階預備](./src/assets/screen/6.png)

### 20. 設定 · 語言與通知

十種介面語言、淺色／深色／跟隨系統、完成後作業系統通知。

![設定語言與通知](./src/assets/screen/20.png)

### 21. 設定 · 供應商

預設本機 Grok 閘道，並整合 24 款雲端與本機對話、15 款影像及 14 款影片供應商卡片。

![設定供應商](./src/assets/screen/21.png)

### 22. 分鏡故事板 · Studio Pro 影視暗房（`v2.1.0`）

成片就緒度 Bento 總覽、8 款電影級 LUT 調色風格與 5 色基因色票、黃金三秒開局診斷與情緒張力曲線、程序化音效試聽，以及帶 SMPTE 24fps 時碼與光學參數徽章的分鏡卡。

![分鏡故事板 Studio Pro](./src/assets/screen/22.png)

### 23. 全螢幕動態分鏡試映室（`v2.1.0`）

出片前以 Ken Burns 動態推鏡、對白字幕、即時 LUT 調色與 9:16 TikTok／Reels／Shorts 平台安全框疊層預演整集節奏。

![動態分鏡試映室](./src/assets/screen/23.png)

### 24. 物理攝影機與光學鏡頭控制台（`v2.1.0`）

為每一鏡獨立鎖定電影機身感光元件（`ARRI Alexa 35`、`Kodak Vision3 35mm`、`Cooke 2.39:1 變形寬銀幕`、`90年代復古 DV`）、定焦鏡頭焦段（`16mm–135mm`）、景深光圈（`f/1.4–f/11`）與機械運鏡軌跡。

![物理攝影機與光學鏡頭控制台](./src/assets/screen/24.png)

---

## 功能總覽

| 領域 | 你能做什麼 |
|------|------------|
| **故事 Stories** | 多故事管理、封面 AI、風格聖經（**進階風格／鐵則碼板**，只套用文字）、**章節**、多選**劇情段落**、cast 綁定（角色／場景／道具／**動作**）、`.idm.zip` 備份匯入匯出 |
| **人物 Characters** | 全域角色庫、soul.md／SoulMD Hub、多角度角色表、身份鎖定、**進階碼板**（外貌／服裝／聲線／習慣／鐵則）、**攝影集**（場景／道具／動作靜圖寫入 `profileJson.photoBook`；桌面出片依 MediaGen 影片步驟 `character-photoshoot-clip` 再 `concatOnly`；CLI 仍可 `ai-clips`／`slideshow`——無新 generate 頻道）、外部參考、介紹片 **鏡頭範本**、**僅憑靜圖人工智能填充**（視覺參考） |
| **服裝 Costumes** | 服裝庫、換裝、wardrobe 建議、**進階造型／鐵則碼板**（只套用文字）、**僅憑參考圖 AI 填充**、多圖 gallery；**試穿雙寫**角色及戲服多圖庫（`costumes:appendTryOnStill`） |
| **場景 Scenes** | 場景文案、場景板／造型／氣氛、**進階空間／班底／攝影／鐵則碼板**、場景圖庫、**憑靜圖人工智能填充** |
| **道具 Props** | 道具描述、**進階造型／鐵則碼板**、主提示詞、道具板變體、**憑靜圖人工智能填充** |
| **動作 Actions** | 全域**動作指導**庫：多格指示圖（2–6 格）、**進階動勢／攝影／鐵則碼板**、藝術風格、外部參考、選角參考、**憑靜圖人工智能填充**、多圖累積 |
| **MediaGen 生成殼** | 統一材料 → 多圖視覺潤飾 → 出圖／出片（`mediaGen:extract` · `polish` · `generateImage`）；庫頁與時間軸精修共用 |
| **圖庫 UI** | 共用 **EntityGalleryPanel**：大圖預覽、放大／另存／封面／移除／介紹片、縮圖列（預覽 vs 身份鎖定多選） |
| **分鏡與時間軸（三合一）** | **分鏡網格（`/storyboard` 預設）**、**節點流程（`/timeline-v2`）** 與 **專業軌道（`/timeline`）**；條件軌（鏡頭 + 參考）、snap／pack、生成工作區、即時編譯提示、綁定角色／場景／道具／**動作**、6s／10s 時長；**多版本片庫（`timeline:listTakes` · `selectTake` · `deleteTake`）** 支援 **A/B 雙鏡同步對比** |
| **Studio Pro 影視工具（`v2.1.0`）** | **光學攝影機參數艙**（機身、16–85mm 焦段、光圈、運鏡、SMPTE 24fps 時碼）、**動態分鏡試映室**（Ken Burns 推鏡 + 9:16 社交安全框）、**電影級 LUT 調色與 35mm 菲林顆粒**（5 色基因卡 + FFmpeg 燒錄）、**黃金 3 秒張力曲線與程序化 WAV 音效**、**導演提案書 HTML/PDF 匯出**、**`⌘J` AI 導演助手**（`stories:directorCopilot`）、**`⌘K` 指令面板**及 **故事就緒度 Bento 面板** |
| **漫畫 Comics** | 將分鏡排成完整頁（規則格＋漫畫格）、9:16／1:1／16:9、本頁動畫或短劇分鏡方案、多版本本頁影片、只串已有片的頁匯出成片 |
| **劇照 Key art** | 故事宣傳靜圖：封面／海報／劇照／宣傳／社交／大頭／半身／群像；四種出圖方式；多版本 PNG；可選 **設為故事封面** |
| **進階預備** | 選角鎖定 → 分鏡靜圖（**片尾連續**、強制上一段關鍵幀、多參考潤飾）→ 出片；單格**精修靜圖／精修出片**（MediaGen） |
| **音訊／字幕** | **角色專屬聲線庫** + 5 大 TTS 引擎（系統語音／OpenAI／ElevenLabs／Fish Audio／MiniMax Speech-02 + `media:previewTts`）、**4 款字幕風格**（`classic`／`viral-9-16`／`comic`／`minimal`）、分鏡程序化音效混音、xfade／ducking、**9:16 短劇與 16:9 影院一鍵匯出預設** |
| **活動日誌** | 生成／匯出／更新等事件（JSONL），便於除錯 |
| **設定** | **24** 款語言模型／**15** 款影像／**14** 款影片／**5** 款 TTS 供應商、**完成後作業系統通知**、診斷、FFmpeg、網頁伺服器、自動更新、支援報告、法律條款 |
| **CLI `instant-drama`** | 本地 headless 或遠端 invoke；建置／開啟桌面 App；OpenClaw／Hermes agent（**195** 個 IPC channel） |
| **網頁遠控** | 桌面內建 Web Server 或獨立 `instant-drama server`，瀏覽器操作同一份資料 |
| **多語系** | 10 種介面語言（香港書面語、中國大陸書面語、阿語 RTL 等）；語言模型改善／生成前的**配方選擇器**；MediaGen 介面已本地化；**PromptCatalog 與 packs 十語正文**（不得整句複製英文） |
| **自動更新** | 打包版經 GitHub Releases（electron-updater） |

---

## 桌面應用詳解

側欄導航：**故事 · 角色 · 戲服 · 場景 · 道具 · 動作 · 導演工作檯（分鏡 `/storyboard` · 流程 `/timeline-v2` · 軌道 `/timeline`） · 漫畫 · 劇照 · 活動紀錄 · 設定**（並支援 **`⌘K` 全局指令面板** 及 **`⌘J` AI 導演助手**）。

### Stories（故事）

- 建立／編輯／刪除多個獨立短劇專案  
- 狀態、封面有無、排序（例如最近更新）  
- 封面：Zoom／Regenerate／Save As  
- **Import story backup**／**Export backup**（故事級 `.idm.zip`）  
- 編輯分頁：  
  - **Basics**：封面、AI quick create、title、status、art style、style bible（**進階碼板**寫入現有風格／鐵則欄；只套用文字，無 `profileJson` 袋）  
  - **Chapters（章節）**：寫正文（AI 生成／潤飾）；之後填庫以章節為劇情來源  
  - **Cast（選角）**：連結**角色、場景、道具、動作**（搜尋 + 已加入／未加入篩選）  
  - **Script beats（劇情段落）**：每段可多選角色（最多 4）／場景（最多 2）／道具（最多 4）／**動作**（最多 4），並寫 beat screenplay  
- **由劇情建議**（角色、場景、道具、動作、戲服頁，在「AI 填寫」旁邊）：勾選**章節**（`chapter:<id>`）與**段落**（`beat:<id>`）→ `segmentKeys`。桌面預設只勾已綁此實體的段落。不勾選 = 整個故事（章節優先）。  

### Characters（人物）

- **全域角色庫**（故事可選用共用 cast）  
- 搜尋、性別、藝術風格、有無圖片、Soul、語言等篩選  
- 每卡多張參考圖；Edit／Delete  
- 編輯分頁：  
  - **Profile**：名稱、描述、年齡、性別、語言、聲音等；外貌／服裝／聲線／習慣／鐵則可用**進階碼板**（選擇 ID 存入 `profileJson`）；**人工智能填充**可用構思、草稿、soul、**只憑上載靜圖**（視覺參考），或**由劇情建議**  
  - **References**：多角度 bible（front／¾／close-up 等）、body／base／costume 管線、外部參考、身份鎖定、生成專業參考、Intro video **鏡頭範本**  
  - **攝影集**：相冊在 `profileJson.photoBook`（場景／道具／動作靜圖）；桌面出片走 `character-photoshoot-clip` 再 `concatOnly`；CLI `ai-clips`／`slideshow` 經 `characters:renderPhotoBook`  
  - **Costume**：綁定服裝  
- **SoulMD Hub**（soulmd-hub.ysk.hk）：索引建議、匯入 soul.md 作為人物靈魂設定  
- 詳見 [docs/soulmd-hub-ZH.md](./docs/soulmd-hub-ZH.md) · [docs/soulmd-hub.md](./docs/soulmd-hub.md)

### Costumes（服裝）

- 全域服裝庫（可連結 0…N 個角色）  
- **進階造型／鐵則碼板**寫入描述欄（重開不還原卡位）  
- **只憑參考圖 AI 填充**（構思可留空），或**由劇情建議**  
- 多圖 gallery、封面、介紹影片；縮圖支援**身份鎖定多選**  
- 以角色參考圖試穿／換裝（身份鎖定）  
- **接受試穿草稿**後，靜圖會寫入**角色圖庫及此戲服多圖庫**，已連結角色及其他使用者均可瀏覽（`costumes:appendTryOnStill`）  

### Scenes（場景）

- 場景描述與腳本欄位；空間／班底／攝影／鐵則可用**進階碼板**（`profileJson`）  
- 場景 plate、looks、atmosphere  
- 場景圖庫與變體生成  
- **憑靜圖人工智能填充**（依選中／封面靜圖），或**由劇情建議**  

### Props（道具）

- 道具名稱與描述；造型／鐵則可用**進階碼板**（`profileJson`）  
- 道具主提示詞、道具板變體  
- 供時間軸 clip 綁定  
- **憑靜圖人工智能填充**（依參考靜圖），或**由劇情建議**  

### Actions（動作指導）

- **全域動作庫** — 可重用的肢體／走位／場面調度指示（先建庫，再掛入故事）  
- 節奏與肢體／攝影／鐵則可用**進階碼板**（`profileJson`）  
- **多格指示圖**：2／3／4／5／6 格（橫向 strip 或 2×2／2×3）；第 1 格＝第一動作，第 N 格＝最後動作  
- 藝術風格、外部參考圖、由角色／服裝／場景／道具引入 cast 參考  
- **憑靜圖人工智能填充**，或**由劇情建議**；多圖累積（追加指示板、排序、封面）  
- 可掛入故事 cast、劇情段落與時間軸 clip；出片時注入節奏／意圖／鏡頭備註，並可使用指示圖作 image-to-video 參考  

### Comics（漫畫）

- 每個故事一本漫畫書；每一頁是完整多格靜圖，不是時間軸本身  
- **排板**：規則格＋漫畫不規則格；整冊／本頁開本 **直向 9:16**、**方形 1:1**、**橫向 16:9**  
- **分格**：對白、綁定時間軸分鏡、畫風（跟全書或本頁覆寫）  
- **成圖**：生成整頁靜圖；常駐兩張方案卡  
  - **漫畫頁動畫** — 鎖定分欄與印刷版式，運鏡輕  
  - **短劇分鏡** — 鎖定重點／運鏡／材料與時間軸「生成影片」相同  
- **本頁影片** 以格子排版本；指定匯出用主片；只有你選擇才刪  
- **匯出成片** 只串已有片的漫畫頁（`clipSource: comics`），不會改寫故事時間軸  
- 可選把頁面靜圖 **引入時間軸** 做連續鎖定  

### Key art（劇照）

- 每個故事一本劇照冊；每一項是宣傳靜圖（不是漫畫頁，也不是時間軸片段）  
- **題材**：八張卡——封面海報、直立海報、劇照、宣傳圖、社交直圖、主角大頭、半身宣傳、群像  
- 開本 **直向 9:16**／**方形 1:1**／**橫向 16:9** 跟題材建議，可覆寫  
- **材料**：拍攝指示、畫風、多選角色、場景、時間軸分鏡、可選漫畫頁  
- **成圖**：四張常駐出圖方式卡  
  - **全新生成** — 參考圖只鎖定身份  
  - **用此圖改** — 本張成圖做像素底圖（要已有成圖）  
  - **鎖定面貌重畫** — 同一個人，姿勢／裁切可新  
  - **延續上一張** — 同一批人、同一場，下一拍  
- 靜圖版本一格格排；指定主圖；只有你選擇才刪  
- **設為故事封面** 才寫入 `Story.coverPath`，絕不會自動覆寫  

### 導演工作檯：分鏡 · 流程 · 軌道（`v2.1.0`）

- **三合一視圖切換**：**分鏡網格（`/storyboard` 預設）**、**節點流程（`/timeline-v2`）** 與 **專業軌道（`/timeline`）** 共用同一套分鏡資料  
- **AI 導演助手 Copilot（`⌘J`）**：貼上小說或劇本即可 **一鍵自動拆解全集分鏡**（同步建立角色、場景、道具與分鏡卡），或用自然語言進行 **批次改鏡差異預覽**  
- **Studio Pro 影視級導演工具列**：
  - **光學攝影機與鏡頭參數艙** — 自由配搭機身（`ARRI Alexa 35`、`35mm Kodak`、`Cooke 變形寬銀幕`、`Vintage VHS`）、定焦鏡頭（`16 / 24 / 35 / 50 / 85mm`）、光圈景深（`f/1.4–f/11`）、運鏡軌跡與 SMPTE `HH:MM:SS:FF` 24fps 時碼  
  - **全螢幕動態分鏡試映室** — 出片前以 Ken Burns 動態推鏡、對白字幕、即時 LUT 調色與 **9:16 TikTok／Reels／Shorts 安全框疊層** 預演整部短劇節奏  
  - **電影級 LUT 調色台** — 8 款大師級色彩預設（`Kodak 2383`、`Teal & Orange`、`Cyberpunk 霓虹`、`王家衛流光`、`A24 冷調`、`銀鹽黑白`、`黃金時刻`、原色）＋ 5 色基因卡 ＋ 35mm 菲林顆粒  
  - **黃金 3 秒張力曲線與程序化音效** — 短劇前 3 秒留存評分、情緒張力曲線圖，以及零外部依賴的純 16-bit PCM WAV 音效合成器（暴雨夜、懸疑重低音、怒跳心跳、轉場呼嘯、懸疑爬升、霓虹電流）  
  - **導演提案書與通告單匯出器** — 一鍵匯出可列印 PDF 的獨立暗黑風提案書 HTML  
- **非破壞性多版本片庫與 A/B 雙鏡對比**：每次出片自動歸檔至 `<entryId>_takes.json`，支援雙播放器同步重播、一鍵切換採用版本或清理舊片  
- 選擇當前故事；**Play**／**Undo**／**Redo**；**Generate** 批次生成；**Export** 成片；**Export history**  
- 總時長、ready 數、Video 模式、AI clip 6s 或 10s  
- 時間軸縮放、**Timeline snap**、snap grid、**Pack clips**、條件軌與生成工作區
- 流程顯示：**已編譯提示**、分階段流程圖（載入參考 → 提示 → 靜幀 → 影片）  
- **Clip editor**：綁定角色／場景／道具／**動作**、時長、beat screenplay（`[MOOD]`／`[ATMO]`／`[DIALOGUE]` 等標記）  
- 單 clip：**Generate this clip**／**Regenerate**／**Continue video**／**A/B 版本對比**／**光學鏡頭艙**  
- 失敗可重試；支援取消生成、只重試失敗片段  
- **匯出成片對話框**：9:16 短劇／16:9 影院快速預設包、電影級 LUT 與 35mm 顆粒燒錄、4 款字幕樣式（`classic`／`viral-9-16`／`comic`／`minimal`）、角色聲線庫 TTS、分鏡音效混音、轉場 xfade、音量 ducking  

### Advanced prep（進階預備）

由 Timeline 的 **Advanced** 開啟：

1. **Cast lock** — 鎖定出場人物造型  
2. **Storyboard stills** — 依 beat 批量生成關鍵靜幀，並鎖定上一段連續性  
   - 由影片補靜圖時優先抽取**片尾幀**；出片後亦以片尾更新 continuity  
   - 下一段靜圖／出片**編輯底圖**優先使用上一段 continuity keyframe  
   - 潤飾可同時附上一段、cast、庫圖等多張參考  
   - 批量「缺失」會補齊較前仍缺靜圖的段落，避免 silently 只做文字連續  
   - 狀態標籤說明**需更新／需先補上一段／就緒**  
3. **Video** — still ready 後入佇列出片（可 skip 已有影片）  
4. **單格精修** — **精修靜圖**（`timeline-still`）或**精修出片**（`timeline-clip`）開啟 MediaGen 材料殼  

適合要「先鎖定連貫再出片」的專業流程。

### Activity（活動日誌）

- 檢視本機 `activity.jsonl` 類事件  
- 生成、匯出、更新、支援報告等軌跡  
- 協助排查 API／管線問題  

### Settings（設定）

| 區塊 | 內容 |
|------|------|
| **LLM** | **24** 款 OpenAI-compatible 預設；首選 **Grok Gateway**（`http://127.0.0.1:3847`）；支援 OpenAI、Anthropic Claude、Google Gemini、OpenRouter、xAI、DeepSeek、Kimi、通義千問 Qwen、智譜 GLM、豆包、MiniMax、Groq、SiliconFlow、Ollama、LM Studio、vLLM、自訂端點 |
| **影像** | **15** 款供應商：Grok Gateway、OpenAI GPT Image、Google Imagen、方舟 **Seedream**、fal.ai FLUX、Black Forest Labs、Recraft V3、Ideogram V3、Stability AI、SiliconFlow、智譜 CogView-4、萬相、xAI Aurora、ComfyUI、SD WebUI |
| **影片** | **14** 款供應商（`auto`／`http`／`stub`）：Grok `/v1/videos`、**Seedance**、OpenAI **Sora 2**、Google **Veo 3.1**、**Kling 可靈**、**Runway Gen-4**、**Luma Ray 2**、**MiniMax 海螺**、**阿里萬相 Wan**、**智譜 CogVideoX**、SiliconFlow、fal.ai、ComfyUI、自訂異步端點 |
| **配音／TTS** | **5** 大角色專屬聲線庫引擎：系統內建語音、OpenAI TTS、ElevenLabs Multilingual v2、Fish Audio、MiniMax Speech-02 |
| **診斷** | 測試 Chat、列模型、連線狀態 |
| **FFmpeg** | 硬依賴；可指定 `FFMPEG_PATH` |
| **網頁伺服器** | 啟用瀏覽器遠控、埠、權杖、僅本機／區網 |
| **自動更新** | 檢查／下載／重啟（打包版；開發模式略過） |
| **支援報告** | 匯出診斷 JSON（**API key 已遮罩**） |
| **介面語言** | 見下方多語系 |
| **法律** | 免責聲明與可接受使用政策（AUP）；版本變更時需再次同意 |

---

## 推薦工作流

```text
① 設定 → 貼上 API Key → 測試 Chat
② Stories → 先寫章節 → 再拆劇情段落
③ Characters → 生成多角度角色表 → 鎖定身份
   （或上載靜圖 → 只憑圖 AI 填充角色資料）
   （或由劇情建議 → 勾選章節／段落）
④ Scenes / Props / Costumes / Actions → 補齊資產
   （Actions：生成多格指示圖）
⑤ 故事 Cast → 連結角色、場景、道具、動作
⑥ 劇情段落 → 每段綁定資產（含動作）
⑦ Timeline → 排 clip、寫 beat screenplay
   或 Comics → 選模板 → 寫分格 → 生成漫畫頁 → 本頁影片
   或 劇照 → 選題材 → 綁角色 → 選擇出圖方式 → 生成靜圖／設為封面
⑧ Advanced prep → stills（連貫）→ 出片
⑨ Export → 成片（可選 TTS／字幕）；漫畫亦可只串已有片的頁自行匯出成片
```

Demo：開發時可載入示範故事；CLI 亦有 `instant-drama stories seed-demo`。

---

## 安裝與啟動

### 只裝 CLI（npm 全域）

```bash
npm install -g instant-drama-magician
instant-drama doctor --json
```

完整指令見 [命令列 CLI（`instant-drama`）](#命令列-cliidm)。npm 套件名：**`instant-drama-magician`**。

### 安裝包（使用者）

| 平台 | 產物 |
|------|------|
| **Linux / Ubuntu** | `.AppImage`、`.deb` |
| **Windows** | NSIS 安裝程式 |
| **macOS** | `.dmg` |

本機建置後產物在 `release/`；或由 GitHub Releases 下載。

```bash
# Linux 範例
sudo dpkg -i release/instant-drama-magician_2.1.0_amd64.deb
# 或
./release/InstantDrama\ Magician-2.1.0.AppImage
```

亦可用 CLI：

```bash
instant-drama build --target installer
instant-drama open
```

### 開發者快速開始

```bash
# （建議）另開終端啟動 Grok OpenAI-compatible Gateway
# gctoac start  →  http://127.0.0.1:3847

cd instant-drama-magician
npm install
npx prisma db push
npm run dev
```

1. **設定** → API key → **測試 Chat**  
2. 建立或載入故事 → 時間軸生成  
3. 匯出成片  

詳見 [docs/grok-gateway-ZH.md](./docs/grok-gateway-ZH.md)。

### 常用 npm scripts

| 指令 | 說明 |
|------|------|
| `npm run dev` | Electron 開發模式 |
| `npm run build` | 編譯 main／preload／renderer |
| `npm test` | Vitest |
| `npm run dist:linux` / `dist:win` / `dist:mac` | 分平台安裝包 |
| `npm run instant-drama -- …` | 執行 CLI（無需全域 link） |

---

## 命令列 CLI（`instant-drama`）

用終端控制**整套**能力：本地 headless runtime，或連線已啟動的 Web Server。適合腳本、CI、**OpenClaw／Hermes** 等 agent。

全域安裝後 PATH 上會有：**`instant-drama`**。

### 全域安裝 CLI（推薦）

需要 **Node.js 20+**。npm 套件：[instant-drama-magician](https://www.npmjs.com/package/instant-drama-magician)。

```bash
npm install -g instant-drama-magician

# 驗證
instant-drama --help
instant-drama doctor --json
instant-drama version
```

#### CLI 更新（npm）

```bash
instant-drama update              # 檢查 npm registry 是否有新版
instant-drama update install --yes   # 全域安裝 latest（會驗證版本）
instant-drama update install 2.1.0 --yes   # 釘選版本
```

`instant-drama doctor` 亦會報告 npm 更新狀態（可用 `IDM_SKIP_UPDATE=1` 略過）。

#### 桌面 App 更新（GitHub Releases）

打包安裝版使用 **electron-updater**。啟動後會安靜檢查 GitHub Release；若有新版會顯示 **頂部橫幅 + Toast**。  
**設定 → 應用程式 → 更新**：檢查／下載／重啟安裝。

你會得到：

| 指令 | 用途 |
|------|------|
| `instant-drama` | CLI（唯一指令名；避免與 npm 上無關套件 `idm` 撞名） |

全域安裝後常見用法：

```bash
instant-drama --local stories list --json
instant-drama server start --port 8787
instant-drama channels list --json          # 195 個 channel
```

> **說明：** 全域安裝提供 **CLI／headless／網頁伺服器** 控制面（故事、角色、生成、匯出輔助、agent 工具）。若要 **建置或開啟 Electron 桌面 GUI**（`instant-drama build`／`instant-drama open`），仍需完整 git clone、`npm install`（含 Electron 等 devDependencies）以及本機 `release/` 產物。

### 從本倉庫安裝

```bash
git clone https://github.com/yanshekki/instant-drama-magician.git
cd instant-drama-magician
npm install
npm link                 # 將 instant-drama 掛上 PATH
# 或不 link：
npm run instant-drama -- doctor --json
```

### 模式

| 模式 | 條件 | 行為 |
|------|------|------|
| **local** | `--local` 或無 URL | 操作 `IDM_DATA_DIR`（預設：與桌面相同的 OS app data 根） |
| **remote** | `--url` / `IDM_URL` | `POST {url}/api/invoke` + Bearer |

### 常用指令

```bash
# 診斷（channel 數為 195）
instant-drama doctor --json
instant-drama channels list --json

# 任意 channel
instant-drama invoke stories:list --json
instant-drama invoke generation:run '["storyId"]' --json

# Domain sugar
instant-drama stories list --json
instant-drama stories create --title "我的短劇" --json
instant-drama characters list --json
instant-drama chapters list --args '["STORY_ID"]' --json
instant-drama scenes ai-fill --args '[{"storyId":"…","suggestFromStory":true,"segmentKeys":["chapter:…","beat:…"]}]' --json
instant-drama costumes list --json
instant-drama costumes append-try-on-still --args '[{"costumeId":"…","sourcePath":"/path/to/still.png"}]' --json
instant-drama mediaGen extract --args '[{"kind":"timeline-still","storyId":"…","entryId":"…"}]' --json
instant-drama mediaGen polish --args '[{...}]' --json
instant-drama mediaGen generate-image --args '[{...}]' --json
instant-drama timeline get-advanced-prep --args '["STORY_ID"]' --json
instant-drama videoPrep create --args '[{"kind":"timeline-clip","storyId":"…","entryId":"…","stillOnly":true}]' --json
instant-drama invoke actions:list --json
instant-drama generation run <storyId> --json
instant-drama settings get --json
instant-drama ai status --json
instant-drama media check-ffmpeg --json

# 桌面生命週期（macOS · Ubuntu · Windows）
instant-drama build                         # 本機 unpacked
instant-drama build --target installer      # dmg / AppImage+deb / nsis
instant-drama open                          # 開啟已打包 App
instant-drama open --dev                    # 開發模式
instant-drama open --build-if-missing

# 網頁伺服器
instant-drama server start --port 8787 --data-dir ./data

# Agent 工具定義
instant-drama tools schema --openai > tools.json
```

**Namespaces 示例：**  
`actions` · `activity` · `ai` · `app` · `chapters` · `characters` · `comics` · `costumes` · `diagnostics` · `gateway` · `generation` · `keyArt` · `media` · `mediaGen` · `project` · `props` · `scenes` · `settings` · `shell` · `souls` · `stories` · `support` · `timeline` · `updates` · `videoPrep` · `webServer`

Headless 檔案對話框替代：`IDM_PICK_FILE`、`IDM_SAVE_PATH`。

完整說明：[docs/cli-ZH.md](./docs/cli-ZH.md) · Agent：[docs/agent-cli-ZH.md](./docs/agent-cli-ZH.md) · OpenClaw skill：[`skills/idm/SKILL-ZH.md`](./skills/idm/SKILL-ZH.md)

---

## 網頁遠控與自架

### 方式 A — 桌面 App 內建（推薦）

1. 開啟 Electron 桌面版  
2. **設定 → 網頁伺服器（瀏覽器控制）**  
3. 啟用、複製網址與權杖  
4. 瀏覽器開啟；與桌面**共用同一 userData**  

### 方式 B — 獨立進程

```bash
npm run build:web
export IDM_DATA_DIR=./data
export IDM_AUTH_TOKEN='your-long-secret'
export IDM_PORT=8787
export DATABASE_URL="file:${IDM_DATA_DIR}/instant-drama.db"
npx prisma db push
instant-drama server start
# 瀏覽器 → http://127.0.0.1:8787  貼上 token
```

詳見 [docs/self-host-ZH.md](./docs/self-host-ZH.md)。

---

## AI 與媒體供應商

### LLM（對話／劇本／風格）

- 統一 **OpenAI-compatible** Chat Completions  
- 預設：**Grok CLI Gateway**（常見埠 `3847`；舊埠可自動遷移）  
- 亦可：OpenAI、Custom base URL、**Kimi（Moonshot）** 等  

### 影像

- 可與 LLM 共用或獨立設定  
- 支援 Gateway images API、方舟 **Seedream** 等（視設定）  

### 影片

| 模式 | 行為 |
|------|------|
| `auto` | 優先真實影片 API；失敗可回落 stub |
| `http` | 固定走 OpenAI 風格 `/v1/videos` 等 |
| `stub` | 色塊佔位（無真實模型） |

- 時長對齊供應商：**僅 6 或 10 秒**（Grok 影片）  
- **Seedance（火山方舟）** 可作獨立影片供應商  
- 設定：輪詢間隔、逾時、重試、併發、畫面比例  

詳見 [docs/video-providers-ZH.md](./docs/video-providers-ZH.md)、[docs/grok-gateway-ZH.md](./docs/grok-gateway-ZH.md)。

### FFmpeg

- **硬依賴**：拼接、轉場、混音、字幕燒錄、匯出  
- 經 **`ffmpeg-static`** 打包；亦可設 `FFMPEG_PATH`  

> **誠實邊界：** 成片觀感取決於你選的模型與提示詞；本工具負責工作流、連貫性與匯出管線，不保證「影院級」自動出片。商店簽章／Notarize 需自備憑證。

---

## 多語系

介面語言（設定內切換）：

| 代碼 | 語言 |
|------|------|
| `zh-HK` | 繁體中文（香港）— 預設之一 |
| `zh-CN` | 簡體中文 |
| `en` | English |
| `es` | Español |
| `hi` | हिन्दी |
| `ar` | العربية（RTL） |
| `pt-BR` | Português（Brasil） |
| `fr` | Français |
| `ja` | 日本語 |
| `ru` | Русский |

---

## 資料目錄與備份

每個 profile 只有 **一個 data root**（DB、設定、媒體同根），由 `src/domain/appPaths.ts` 解析。

| 情境 | Linux (Ubuntu) | macOS | Windows |
|------|----------------|-------|---------|
| **安裝版／CLI 預設** | `~/.config/instant-drama-magician/` | `~/Library/Application Support/instant-drama-magician/` | `%APPDATA%\instant-drama-magician\` |
| **開發 `npm run dev`** | `~/.config/instant-drama-magician-dev/` | `~/Library/Application Support/instant-drama-magician-dev/` | `%APPDATA%\instant-drama-magician-dev\` |
| **覆蓋** | `IDM_DATA_DIR` 或 `--data-dir` | 同左 | 同左 |
| **Profile** | `IDM_PROFILE=default\|dev\|…` | 同左 | 同左 |

data root 內固定：

```
instant-drama.db   settings.json   media/   logs/   cache/   exports/
```

首次啟動可能會把舊資料（如 `prisma/dev.db`、`~/.local/share/idm`）**複製**進來（不會自動刪舊目錄）。

**備份：**

- 故事級：Stories 頁 **Export backup**（`.idm.zip`）  
- 全量：App 資料備份能力／支援報告（見設定與 CLI `support`）  

清除安裝版本機資料（**會刪除故事與媒體**）：

```bash
rm -rf ~/.config/instant-drama-magician
```

> 安裝包 **不會** 把你本機測試資料打進去；若裝完看到舊故事，多半是本機 userData 共用／殘留。

---

## 技術架構

| 層 | 技術 |
|----|------|
| 桌面 | Electron + electron-vite |
| UI | React 18 + TypeScript + Tailwind |
| 資料 | SQLite + Prisma |
| 媒體 | FFmpeg；時間軸 UI |
| 整合 | OpenAI-compatible HTTP；Grok Gateway |
| 執行時 | 共用 `registerAllHandlers` → Electron IPC / Web `/api/invoke` / CLI `instant-drama invoke` |

架構說明：[docs/architecture-ZH.md](./docs/architecture-ZH.md)

---

## 文件索引

**規則：** 檔名**無** `-ZH` 為英文版；**有** `-ZH` 為中文版。成對文件內容必須對等。

完整目錄與準則事實表：**[docs/README-ZH.md](./docs/README-ZH.md)** · **[docs/README.md](./docs/README.md)**

| 英文 | 中文 | 主題 |
|------|------|------|
| [docs/README.md](./docs/README.md) | [docs/README-ZH.md](./docs/README-ZH.md) | 文件總覽 + 準則 |
| [docs/project-brief.md](./docs/project-brief.md) | [docs/project-brief-ZH.md](./docs/project-brief-ZH.md) | 產品規格 |
| [docs/cli.md](./docs/cli.md) | [docs/cli-ZH.md](./docs/cli-ZH.md) | CLI（195 channels） |
| [docs/blender.md](./docs/blender.md) | [docs/blender-ZH.md](./docs/blender-ZH.md) | Blender 空間外掛 |
| [docs/agent-cli.md](./docs/agent-cli.md) | [docs/agent-cli-ZH.md](./docs/agent-cli-ZH.md) | Agent／OpenClaw |
| [docs/self-host.md](./docs/self-host.md) | [docs/self-host-ZH.md](./docs/self-host-ZH.md) | 網頁遠控 |
| [docs/grok-gateway.md](./docs/grok-gateway.md) | [docs/grok-gateway-ZH.md](./docs/grok-gateway-ZH.md) | Grok Gateway |
| [docs/video-providers.md](./docs/video-providers.md) | [docs/video-providers-ZH.md](./docs/video-providers-ZH.md) | 影片／影像供應商 |
| [docs/soulmd-hub.md](./docs/soulmd-hub.md) | [docs/soulmd-hub-ZH.md](./docs/soulmd-hub-ZH.md) | SoulMD Hub |
| [docs/commercial.md](./docs/commercial.md) | [docs/commercial-ZH.md](./docs/commercial-ZH.md) | 分發與更新 |
| [docs/release.md](./docs/release.md) | [docs/release-ZH.md](./docs/release-ZH.md) | 發版 checklist |
| [docs/legal.md](./docs/legal.md) | [docs/legal-ZH.md](./docs/legal-ZH.md) | 法律版本 |
| [docs/testing.md](./docs/testing.md) | [docs/testing-ZH.md](./docs/testing-ZH.md) | 測試 |
| [docs/architecture.md](./docs/architecture.md) | [docs/architecture-ZH.md](./docs/architecture-ZH.md) | 架構 |
| [docs/beta.md](./docs/beta.md) | [docs/beta-ZH.md](./docs/beta-ZH.md) | 歷史 Beta |
| [docs/production-ux.md](./docs/production-ux.md) | [docs/production-ux-ZH.md](./docs/production-ux-ZH.md) | 歷史 UX |
| [docs/rc.md](./docs/rc.md) | [docs/rc-ZH.md](./docs/rc-ZH.md) | 歷史 RC |
| [skills/idm/SKILL.md](./skills/idm/SKILL.md) | [skills/idm/SKILL-ZH.md](./skills/idm/SKILL-ZH.md) | OpenClaw skill |
| [resources/README.md](./resources/README.md) | [resources/README-ZH.md](./resources/README-ZH.md) | App 圖示 |

---

## 👤 創作者

**Ki (yanshekki)** — 全端開發者、量化交易者、[YSK Limited](https://ysk.hk/) 創辦人。

🌐 [linktr.ee/yanshekki](https://linktr.ee/yanshekki) · 📄 [產品頁](https://ysk.hk/products/instant-drama) · 🏢 [ysk.hk](https://ysk.hk/)

### ☕ Support / Donate

如「瞬劇魔法師」有助於你的短劇創作與製作流程，歡迎請我喝一杯咖啡，以支持開發。

| 網路 | 地址 |
| --- | --- |
| **EVM** (ETH/BSC/AVAX) | `yanshekki.eth` |
| **NEAR** | `yanshekki.near` |
| **ADA** (Cardano) | `$yanshekki` |

---

## 授權與聯絡

- **License：** MIT  
- **Vendor：** YSK Limited  
- **Email：** [email@ysk.hk](mailto:email@ysk.hk)  
- **Repository：** 見 `package.json` → `repository.url`  

歡迎用 Issues 回報問題；匯出**支援報告**時請一併附上（設定內，密鑰已遮罩）。

---

**瞬劇魔法師** — 把 AI 短劇從靈感做成可剪、可匯、可迭代的專業工作流。

---

[YSK Limited](https://ysk.hk/) · [https://ysk.hk/](https://ysk.hk/) · [email@ysk.hk](mailto:email@ysk.hk)

Copyright © 2026 YSK Limited.
