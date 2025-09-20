// 图片识别配置文件
// 将这个文件放在 images/config.js

const IMAGE_CONFIG = {
  // 图片文件路径配置
  paths: {
    'baifang.png': 'images/baifang.png',
    'zijian.png': 'images/zijian.png', 
    'youhao.png': 'images/youhao.png',
    'zhidao.png': 'images/zhidao.png',
    'badaoxiangzhu.png': 'images/badaoxiangzhu.png',
    'baochou.png': 'images/baochou.png',
    'jiangmouxi.png': 'images/jiangmouxi.png',
    '3dadao.png': 'images/3dadao.png',
    'buqi.png': 'images/buqi.png',
    'huojin.png': 'images/huojin.png',
    'tongjintiegu.png': 'images/tongjintiegu.png',
    'wuxueguicai.png': 'images/wuxueguicai.png',
    'maojueguanyu.png': 'images/maojueguanyu.png'
  },

  // 识别阈值配置
  thresholds: {
    'baifang.png': 0.8,
    'zijian.png': 0.8,
    'youhao.png': 0.8,
    'zhidao.png': 0.8,
    'badaoxiangzhu.png': 0.7,
    'baochou.png': 0.8,
    'jiangmouxi.png': 0.8,
    '3dadao.png': 0.7,
    'buqi.png': 0.8,
    'huojin.png': 0.8,
    'tongjintiegu.png': 0.8,
    'wuxueguicai.png': 0.8,
    'maojueguanyu.png': 0.8
  },

  // 图片描述（用于调试）
  descriptions: {
    'baifang.png': '拜访图标',
    'zijian.png': '自荐图标', 
    'youhao.png': '友好图标',
    'zhidao.png': '指导图标',
    'badaoxiangzhu.png': '八道香主',
    'baochou.png': '报仇图标',
    'jiangmouxi.png': '蒋谋喜',
    '3dadao.png': '三大刀',
    'buqi.png': '补气丹',
    'huojin.png': '活筋散',
    'tongjintiegu.png': '通筋铁骨',
    'wuxueguicai.png': '五行归财',
    'maojueguanyu.png': '毛爵关羽'
  }
};

// 导出配置
if (typeof module !== 'undefined' && module.exports) {
  module.exports = IMAGE_CONFIG;
} else if (typeof window !== 'undefined') {
  window.IMAGE_CONFIG = IMAGE_CONFIG;
}