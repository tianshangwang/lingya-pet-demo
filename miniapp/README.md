# 灵芽微信 / 抖音小程序

同一套 uni-app Vue 3 源码可编译为微信小程序和抖音小程序，复用线上千问接口与本地长期记忆。

## 首次配置

1. 微信 AppID 已配置；申请抖音小程序后，在 `src/manifest.json` 中填写 `mp-toutiao.appid`。
2. 在微信公众平台和抖音开放平台，把 `https://lingya-api-wtjogpjfpu.cn-beijing.fcapp.run` 加入 request 合法域名/网络请求域名。
3. 安装依赖：`npm install`。

## 构建

- 微信开发版：`npm run dev:weixin`
- 微信发行版：`npm run build:weixin`
- 抖音开发版：`npm run dev:douyin`
- 抖音发行版：`npm run build:douyin`

产物分别位于 `dist/build/mp-weixin` 和 `dist/build/mp-toutiao`。使用对应平台的开发者工具导入产物，然后进行真机调试、上传和审核。

API Key 只保存在阿里云函数计算环境变量中，不得写入小程序源码。
