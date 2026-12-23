# 拾题 · Java 面试练习

前端使用 Vue 3、TypeScript、Vite 和 Tailwind CSS。完全静态，不需要服务器端数据库或密钥。使用 Node 22.12+ 或 24，在项目目录运行以下命令。

```sh
npm ci
npm run dev
npm run build
```

构建会输出 dist 目录和可独立打开的 Java-Study.html。部署只上传 dist 的内容。单文件用于离线阅读，浏览器对本地文件的存储策略可能不同，换设备或域名前请导出记录。

## 发布到 Cloudflare Pages

在 Workers & Pages 里创建 Pages 项目，选择直接上传，上传 Java-Study-Pages.zip 并部署。也可在本地构建后运行以下命令，第一次创建项目时根据提示登录并选择账户。

```sh
npx wrangler@4 login
npx wrangler@4 pages project create java-study-527 --production-branch main
npx wrangler@4 pages deploy dist --project-name java-study-527 --branch main
```

如使用已存在的项目，请省略 create 并修改项目名。默认域名可公开访问。noindex 只能提示搜索引擎不要索引。纯静态包中包含全部题目和答案，隐藏答案只用于练习。需要私密访问时先确认生产域名和其他访问入口都受访问策略保护。

## 维护与验证

questions.json 保存每题独立的题干、选项、答案、解题依据和争议标记。lessons.txt 按行维护共享原理，字段依次为题号列表、考点、原理、拓展和可选示例，用竖线分隔。章节短行是分类名。prepare.mjs 按题号关联并生成 11 个分卷和一个索引。答案均为复习参考。55 道有歧义的题目不计分。新增题目时同步检查构建脚本和界面数量。Spring Boot 注册机制参考 [Spring 官方迁移说明](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-3.0-Migration-Guide)。

浏览器测试在 Linux x64 下执行。先 npm run build，在另一个终端启动 python3 -m http.server 4182 --bind 127.0.0.1 --directory dist，再运行 npm test。测试涵盖桌面和移动视口、逐题展开、答题、笔记、收藏、订正、考试和离线缓存。浏览器二进制仅为测试依赖，不会部署。

背题只记学习进度，练习在核对有选项的答案时更新最近对错，考试交卷后才判分。多选需完全一致。导出包含收藏、学习、掌握、笔记和最近对错，不包含未交卷的考试。恢复时覆盖同题记录。浏览器清理站点数据可能同时清理离线缓存与进度。
