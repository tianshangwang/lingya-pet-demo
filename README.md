# 灵芽 · 在线体验版

这是“灵芽｜宠物AI数字分身”的公开静态演示版本。

当前版本：V0.7，千问实时对话、AI 记忆确认、全屏移动端聊天、摸宠物反馈、语音输入与照片更新。

- 正式域名：<https://wcyai.cn/>
- GitHub Pages：<https://tianshangwang.github.io/lingya-pet-demo/>
- 微信 / 抖音小程序工程：[`miniapp/`](miniapp/)
- 完整开发源码保存在独立的私有仓库中
- 宠物照片和养成数据仅保存在访问者当前浏览器
- 当前版本用于产品和交互验证，不提供宠物医疗诊断

## 小程序适配

`miniapp` 采用 uni-app Vue 3，一份源码分别生成微信 `mp-weixin` 与抖音 `mp-toutiao` 产物。已接入同一千问后端、本地对话记录和长期记忆；发布前只需填写两个平台各自的 AppID，并在平台后台配置 HTTPS 请求域名。

