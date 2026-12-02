// 图片路径相对于本配置文件；字号单位为 px。
export default {
  name: {
    text: "WDQL",
    fontSize: 200,
    color: "#000000"
  },
  identity: {
    text: "同济大学 启迪书院 数据科学与大数据技术",
    fontSize: 28,
    color: "#fff4d1",
    strokeColor: "#262a20",
    strokeWidth: 2 // 单位 px
  },
  personalNote: {
    paragraphs: [
      "向来恬然自若，偶尔亦复自疑",
      "在每个深夜思考人生意义",
      "点完外卖方觉人间值得",
      "情绪上头，暴更万字小说",
      "灵光一现，代码敲出火花",
      "烧香沏茶、窗外远山含黛",
      "默默做一名无情键修"
    ],
    color: "#fff4d1",
    opacity: 0.9 // 0 完全透明，1 完全不透明
  },
  background: {
    src: "../主页素材/02D00312DD556F098C6A713739CFA3B8.jpg",
    opacity: 0.8, // 0 完全透明，1 完全不透明
    // 仅控制显示裁切，不修改素材。各边为原图对应方向的裁去比例。
    // 替换为普通背景图片后，可将这四项均设为 0。
    crop: { top: 0.135, bottom: 0.295, left: 0, right: 0 }
  },
  piano: {
    src: "../主页素材/piano-transparent.png",
    // 四边到首屏对应边缘的距离；支持 %、px、vw、vh 等 CSS 单位。
    // 例如 left 为 55%、right 为 0%，表示横向占据首屏右侧 45%。
    top: "0%",
    bottom: "0%",
    left: "55%",
    right: "0%"
  }
};
