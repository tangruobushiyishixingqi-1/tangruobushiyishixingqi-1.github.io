export default {
  displayCount: 7, // 展示的项目星球数量
  explosionProbability: 1 / 2, // 爆炸特效触发概率：0 从不触发，1 每次触发。
  explosionSound: {
    src: "/主页素材/propre-collapse-preview.wav", // 音效路径；留空可关闭音效。
    volume: 5, // 音量倍数：0 静音，1 原音量，2 两倍。
  },

  // showDetails：是否显示详情入口；url 为单入口，links 为多个入口（优先使用）。
  // linkLabel / links[].label：按钮文字。
  // explosionColor：爆炸特效主题色，与对应星球一致。
  projects: [
    { id: "project-01", explosionColor: "#C69955", name: "智能印章处理器", intro: "从一张图片，到一枚可以带走的印章。\n\n这是一个连接图像处理与实体打印的微信小程序。用户上传图片后，程序将自动提取出黑白线稿，用户可以预览处理结果、手动调整细节，再通过蓝牙将图像发送到打印设备，完成从屏幕到纸面的输出。\n\n我负责小程序端的主要开发，并完成服务接入、蓝牙通信与分包传输等工作。调试过程中，我把上传、编辑、预览和打印串成一条完整流程，也处理了设备通信和页面状态之间的衔接。\n\n我的工作：小程序开发、Canvas 图像呈现与编辑、蓝牙打印调用、服务接入和部署调试。", showDetails: true, links: [
      { label: "打开网页模拟", url: "/project_page/details/smart-stamp/site/index.html" },
      { label: "一则抽象的产品叙事", url: "/project_page/details/smart-stamp/story.html" }
    ] },
    { id: "project-02", explosionColor: "#C3B89A", name: "DietPet 减脂桌宠", intro: "把难以坚持的体重管理，变成一场有人陪伴的养成游戏。\n\nDietPet 是一款桌面宠物与健康管理工具。它把饮食、饮水、运动和体重记录放进同一套日常流程，并让桌宠根据用户的行为给予即时反馈，让抽象的减脂目标变得可见、可互动。\n\n应用同时支持桌面端与移动网页，包含热量计算、食物检索、运动记录、提醒、任务、商店和云端同步等模块。桌宠拥有状态、外观、互动和成长机制，也能在电脑桌面上独立出现。\n\n我的工作：以 Vibe Coding 的方式独立完成产品构思、交互设计、前后端功能整合、桌宠引擎与部署。", showDetails: true, url: "/project_page/details/dietpet/site/index.html", linkLabel: "打开 DietPet" },
    { id: "project-03", explosionColor: "#5B9B97", name: "科研成果数据治理与智能核验 Agent", intro: "让科研成果从“被收集”，走向“有证据地可信”。\n\n我参与构建了一条面向科研成果的数据生产线，将论文与专利的采集、清洗、作者匹配、摘要补全、证据核验和质量门禁串联起来。不确定的结果不会直接进入正式数据库，而是保留来源与问题，等待进一步复核。\n\n项目文件中包含 6,190 条论文记录、3,849 条专利记录，以及由确定性程序、Agent 辅助和人工门禁组成的处理流程。自动化在这里不仅意味着更快，也意味着每一次补全、拒绝和写入都有依据可查。\n\n我的工作：数据清洗与补全脚本、论文作者身份匹配、技术摘要生成、核验 Agent 的数据合同与安全边界、交付前质量检查。", showDetails: true, url: "/project_page/details/research-agent/site/index.html", linkLabel: "查看核验过程" },
    { id: "project-04", explosionColor: "#D5B47A", name: "科研经历：时序场景图预测", intro: "让模型不只理解正在发生什么，也能推演对象关系接下来如何变化。\n\n围绕动态场景图与未来关系预测，我从 8 篇核心论文出发，梳理“结构化表示—时空建模—未来预测—鲁棒性”的研究脉络，并进一步调研长视频理解数据集与评价方式。\n\n在 SceneSayer 复现过程中，我针对多卡训练中的设备绑定、混合精度和跨卡评测汇总形成工程补丁；在此基础上，继续设计长期场景图记忆的四组对照实验。\n\n我的工作：文献与数据集调研、SceneSayer 复现与多卡适配、长视频记忆实验设计。", showDetails: true, url: "/project_page/details/scene-graph/site/index.html", linkLabel: "查看研究详情" },
    { id: "project-05", explosionColor: "#5A9BB7", name: "钢琴智能调律 App", intro: "让听音、判断与电机微调，组成一条可以被看见的调律流程。\n\n这是一款配合步进电机硬件使用的钢琴调律工具。应用通过麦克风分析音高与拍音，判断琴弦偏高或偏低，再向硬件发送拧紧、拧松或保持指令，辅助用户逐步完成调音。\n\n界面将 88 键键盘、弦轴定位、硬件控制、频率分析和重锤复检串成完整流程，并提供模拟模式，在没有真实麦克风和硬件时也能体验全部步骤。\n\n我的工作：以 Vibe Coding 的方式完成产品流程、调律状态机、音频分析、硬件通信适配与交互界面。", showDetails: true, url: "/project_page/details/piano-tuner/showcase/index.html", linkLabel: "查看项目方案" },
    { id: "project-06", explosionColor: "#8E9B7C", name: "《红楼梦》人物关系模拟", intro: "如果故事的顺序发生变化，人物的关系将走向哪里？\n\n我做了一个围绕宝玉与黛玉关系变化的互动模拟程序。程序将小说中的十二个重要事件作为可调整的输入，通过细胞自动机模型模拟关系演变，并用粒子群优化寻找不同事件顺序下的结果。\n\n界面会展示关系变化过程，也能生成关系网络图。这个项目把文学阅读里的一个假设，变成了可以调整条件、观察变化的模型。", showDetails: true, url: "/project_page/details/red-mansion/site/index.html", linkLabel: "打开网页模拟" },
    { id: "project-07", explosionColor: "#7DA1B2", name: "算法与游戏：汉诺塔 / 扫雷", intro: "一个练习如何移动，一个练习如何判断。\n\n我用 C++ 实现了两个经典小游戏。汉诺塔提供递归与栈模拟等求解方式，也能通过动画观察圆盘移动，或亲自尝试完成挑战；扫雷则包含不同尺寸与难度的棋盘，支持翻格、标记和计时。\n\n一个把规则展开成清晰的步骤，一个把信息藏进每一次选择里。它们是我从算法练习走向完整交互程序的两次尝试。\n\n项目内容：汉诺塔多种求解与演示模式、图形化移动过程、手动操作；扫雷多种难度、鼠标操作、地雷标记、计时与棋盘状态管理。", showDetails: true, url: "", links: [
      { label: "打开汉诺塔", url: "/project_page/details/classic-games/hanoi/index.html" },
      { label: "打开扫雷", url: "/project_page/details/classic-games/minesweeper/index.html" }
    ] }
  ]
};
