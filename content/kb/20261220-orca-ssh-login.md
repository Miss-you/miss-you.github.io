---
title: "Orca 通过 SSH 连上了 Mac，为什么新开会话还要登录？"
slug: orca-ssh-login
date: 2026-12-20
lastmod: 2026-12-20
lang: zh
topic: "工程实践"
summary: "SSH 负责连上主机，远端工具还要在对应环境里读到自己的凭据。无桌面 Linux 优先用 SSH，已有桌面登录的 Mac 优先桌面直连。"
tags: [Orca, SSH, macOS, Linux, Antigravity]
draft: false
---

我在 Orca 里配置好 SSH 后，每次打开都能自动连上 Mac mini，项目能打开，新会话也能建，只是 Antigravity 会反复提示「使用 Google 登录」。重新授权后能用一阵，过后又要登录。

遇到同样情况的话，可以先在**出问题的远端 Orca 工作区**打开终端，运行 `agy login --status`，确认当前环境里 Antigravity CLI（`agy`）的登录状态。SSH 认证只解决登录主机这一步，既不能替工具登录 Google，也不会继承手边电脑上的账号。

## 同一台 Mac，谁在启动 agy？

同一台 Mac 上可以跑两套 Orca。一条是 [Orca 的 SSH 连接](https://orca.dev/docs/ssh)，用 WebSocket 经 SSH 隧道连独立后台服务 `orcad`，再由它启动 `agy`。另一条经局域网配对直连已运行的桌面 Orca，由桌面版启动 `agy`。

这次在 Mac mini 上，后台访问登录钥匙串受限，写出的备用授权文件后来又消失了。桌面下钥匙串已解锁，能沿用原有登录状态。

据 [Antigravity CLI 发布说明](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.5.25)，Google 曾修复过刷新凭据时误删备用授权文件的问题。这次没查到是谁删的。

## 怎么选连接方式

- **无桌面的 Linux 服务器**，我会优先用 SSH，仍要在那个运行环境登录 CLI。
- **日常已经在 Mac 桌面登录、需要用钥匙串**，优先用 [Remote Orca Server](https://orca.dev/docs/remote-servers) 直连已运行的桌面实例，不另部署。

## 切换到桌面连接的步骤

1. 两端同处可信局域网，在远端 Mac 确认 `agy` 已登录，保持唤醒并运行桌面 Orca。
2. 在远端 Mac 的 Orca 打开 `设置`，进入 `远程主机` 里的 `远程 Orca 服务器`，在 Share this computer 下点 **Share**（已有链接时点 **Manage**）。

   选 **Another device** 和远端局域网地址，点 **Create link** 后复制 `Access link`。
3. 在手边电脑的同一设置页点 **Add server**，粘贴 `Access link`，填好 `Name` 再点 **Add server** 保存。名称可用 `-desktop` 后缀区分旧 SSH 入口。

   链接注意保密，不要把端口开放到公网。
4. 在手边电脑从刚加的桌面入口打开项目，新建 Antigravity 会话，确认能列出模型且不再提示 Google 登录。看不到项目就在远端桌面 Orca 添加原目录。

2026-12-20 在 Mac mini 和另一台 MacBook Pro 的桌面直连下实测，两台机器各用 `agy acp` 新建两个空会话，四次都列出了模型且无需重登，未发消息。
