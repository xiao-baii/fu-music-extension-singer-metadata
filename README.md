# fu-music 歌手元数据扩展

提供酷狗、酷我、网易云、QQ 音乐和咪咕的歌手搜索与分页作品。播放作品时，音频地址由站点配置的播放音源提供。

## 安装与更新

管理员进入 fu-music 的「公共音源 → 草稿 → 更新来源」，保存下面这一行。

~~~text
singer-metadata https://github.com/xiao-baii/fu-music-extension-singer-metadata/releases/latest/download/version.json
~~~

点击「检查更新」，选择「安装到草稿」或「更新草稿」，再点击「发布草稿」。启用「全站设置 → 启用在线资源」后，从「在线资源 → 搜索 → 歌手」进入。

首次从本地安装的未签名 0.1.2 切换时，在同一草稿卸载旧包、安装签名版，再发布草稿。

## 测试与发布

使用 Node.js 24。执行 `npm ci` 安装构建依赖，`npm test` 运行离线样例。`npm run test:live` 使用真实平台接口验证歌手搜索和作品分页。

更新 `manifest.json` 里的版本号并推送同版本的 Git 标签。GitHub Actions 使用仓库秘密 `SINGER_ALIX_PRIVATE_KEY` 构建签名的 ALIX 和 `version.json`，将它们上传到同一个 Release。各版本沿用同一签名密钥。本地可在设置该环境变量后执行 `npm run build`。

## 许可证

扩展采用 Apache-2.0 许可证。歌曲字段沿用 [Any Listen Online Metadata](https://github.com/any-listen/any-listen-extension-online-metadata) 的数据契约。
