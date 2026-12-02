export default {
  displayCount: 7, // 展示的项目星球数量
  explosionProbability: 1 / 2, // 爆炸特效触发概率：0 从不触发，1 每次触发。

  // showDetails：是否显示详情入口；url 为单入口，links 为多个入口（优先使用）。
  // linkLabel / links[].label：按钮文字。
  // explosionColor：爆炸特效主题色，与对应星球一致。
  projects: [
    { id: "project-01", explosionColor: "#C69955", name: "智能印章处理器", intro: "连接图像处理与实体打印的微信小程序，支持图片转黑白线稿、手动编辑和蓝牙打印。负责小程序开发、Canvas 图像编辑、蓝牙通信及服务接入。", showDetails: true, url: "/project_page/details/smart-stamp/site/index.html", linkLabel: "打开网页模拟" },
    { id: "project-02", explosionColor: "#C3B89A", name: "DietPet 减脂桌宠", intro: "将饮食、饮水、运动和体重记录融入桌宠养成，通过互动反馈陪伴健康管理。以 Vibe Coding 方式独立完成产品构思、交互设计、前后端整合、桌宠引擎与部署。", showDetails: true, url: "/project_page/details/dietpet/site/index.html", linkLabel: "打开 DietPet" },
    { id: "project-03", explosionColor: "#5B9B97", name: "科研成果数据治理与智能核验 Agent", intro: "串联论文与专利的采集、清洗、作者匹配、摘要补全及证据核验，保留来源并通过质量门禁控制写入。参与数据处理脚本、身份匹配、摘要生成及核验流程设计。", showDetails: true, url: "/project_page/details/research-agent/site/index.html", linkLabel: "查看核验过程" },
    { id: "project-04", explosionColor: "#D5B47A", name: "科研经历：时序场景图预测", intro: "围绕动态场景图与未来关系预测开展文献和数据集调研，完成 SceneSayer 复现中的多卡适配，并设计长期场景图记忆对照实验。", showDetails: true, url: "/project_page/details/scene-graph/site/index.html", linkLabel: "查看研究详情" },
    { id: "project-05", explosionColor: "#5A9BB7", name: "钢琴智能调律 App", intro: "配合步进电机，通过麦克风分析音高与拍音，并发送调节指令辅助调律。包含 88 键定位、频率分析、硬件控制、重锤复检及模拟体验。", showDetails: true, url: "/project_page/details/piano-tuner/showcase/index.html", linkLabel: "查看项目方案" },
    { id: "project-06", explosionColor: "#8E9B7C", name: "《红楼梦》人物关系模拟", intro: "将十二个重要事件作为可调整输入，利用细胞自动机模拟宝玉与黛玉的关系演变，并通过粒子群优化探索不同事件顺序下的结果。", showDetails: true, url: "/project_page/details/red-mansion/site/index.html", linkLabel: "打开网页模拟" },
    { id: "project-07", explosionColor: "#7DA1B2", name: "算法与游戏：汉诺塔 / 扫雷", intro: "用 C++ 实现两个经典游戏：汉诺塔支持递归、栈模拟、动画演示与手动挑战；扫雷支持多种难度、翻格、标记、计时和棋盘状态管理。", showDetails: true, url: "", links: [
      { label: "打开汉诺塔", url: "/project_page/details/classic-games/hanoi/index.html" },
      { label: "打开扫雷", url: "/project_page/details/classic-games/minesweeper/index.html" }
    ] }
  ]
};
