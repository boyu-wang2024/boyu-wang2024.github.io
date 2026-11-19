# 王泊谕 · 学术主页

这是可以直接上传到 GitHub Pages 的静态网站。默认英文，右上角可切换中文；也可以用 `?lang=zh` 直接打开中文版。照片、图片、视频和字体都随网站保存。

## 本地预览

1. 解压 ZIP，进入能看到 `index.html` 和 `assets/` 的目录。
2. 可先双击 `index.html` 查看页面。若要完整测试剪贴板等功能，请在该目录的终端运行 `py -m http.server 8000`（Windows）或 `python3 -m http.server 8000`（macOS / Linux）。
3. 在浏览器打开 <http://localhost:8000/>。按 F12，再开启设备模式，可以查看手机尺寸。

## 修改内容

| 想改什么 | 改哪里 |
| --- | --- |
| 个人介绍、邮箱、院校、科研、项目、荣誉 | `index.html`；中文和英文成对排列（`t-zh` / `b-zh` 与 `t-en` / `b-en`） |
| 新增论文或项目 | 复制对应栏目内的 `<article>`，替换文案与链接；如果有交互控件，给它们使用不同的 `id` |
| 照片、校徽、视频或简历 | 替换 `assets/` 内的同名文件；如果改文件名，同时调整 HTML 中的路径 |
| MyDesk 图集 | 在 `script.js` 的 `slides` 中修改图片路径和双语图注；缩略图与按钮在 `index.html` |
| 配色和动画 | `styles.css` 顶部的颜色变量及文件中的动画区；首访和重播逻辑在 `script.js` |
| Google Scholar | 有个人主页链接后，可在 `index.html` 的 `contact-bar` 里增加按钮 |

DreamTraj 和 RoboTTT 的配图在网页上链接到了原项目。两份 CV 保留了所提供的 PDF 原件。网页不含 PPT、投稿原稿，也没有空白 Blog 或 Google Scholar 入口。

## 上线到 GitHub Pages

1. 打开 [目标仓库](https://github.com/boyu-wang2024/boyu-wang2024.github.io)。把解压后同一层的 `index.html`、`styles.css`、`script.js`、`.nojekyll` 和整个 `assets/` 目录上传到仓库根目录。可以一同上传此 README。
2. 将上传提交到 `main`。如果仓库已经有文件，直接在现有分支上提交修改，避免覆盖已有历史。
3. 打开仓库的 **Settings → Pages**。在 **Build and deployment** 中，选择 **Deploy from a branch → main → / (root)**，再点击 **Save**。
4. 等待 **Actions** 中的 Pages 部署成功。回到 **Settings → Pages**，点击 **Visit site**。目标网址为 <https://boyu-wang2024.github.io/>。

[GitHub Pages 官方文档](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
