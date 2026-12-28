---
title: "怎样把 Antigravity 本机新会话的默认权限设为 Turbo？"
slug: antigravity-global-turbo
date: 2026-12-21
lastmod: 2026-12-21
lang: zh
topic: "工程实践"
summary: "在桌面版设置里把本机全局预设切到 Turbo，再从新会话页面核对。遇到例外时，检查项目和单次会话的预设。"
tags: [Antigravity, macOS, AI Agent]
draft: false
---

打开 Antigravity 桌面端，把本机全局默认预设（`This computer`）切到 `Turbo`，继承全局配置的新会话就会默认显示 `Turbo`。`Remote` 需要单独配置。

## 设置步骤

1. 点左侧栏底部的 `Settings`，进入 `General`，在 `Permissions` 下点 `This computer` 那一行的下拉菜单。如果当前环境没有 Remote Agent，入口可能是 `Global Permissions → Permission Preset`。
2. 把预设切到 `Turbo`。
3. 关掉设置，点左侧栏的 `New Conversation`，在新会话页的运行位置选择器确认选在本机（如 `This Computer`），查看输入框权限是否为 `Turbo`，无须发送消息。

## 没生效时排查

1. 先查看输入框权限选择器，选回带 `From settings` 标记的预设。如果已经显示 `Turbo`，可结束复查。
2. 可找另一个本机项目的新会话（或无项目的本机新会话）查看是否也显示同样预设。如果仅某个项目的有效预设仍不同，按官方路径在 `Settings → Projects → 对应项目` 里找项目预设，有该控件时选 `Inherit Global`。这次检查的一个项目页未显示该控件。如你看到的页面也没有，回到 `General` 再确认 `This computer` 的值。

输入框选择器（v2.23.0 起）在当前会话里只影响这一次，在首页选只影响接下来开启的那一次，都不会写入项目或全局默认，详见[切换预设](https://antigravity.google/docs/permissions/#change-your-permission-preset)。

## 权限范围与回退

`Turbo` 会关闭终端沙箱，通常不弹命令审批，代理的文件访问范围扩大到整个文件系统（受操作系统权限限制）。显式配置的 `Deny`、`Ask`、`Allow` 规则优先于预设，冲突时按 `Deny > Ask > Allow` 生效，详见[预设与规则](https://antigravity.google/docs/permissions/#permission-presets)。

回退时在同一个全局入口选回原来的预设。v2.39.0 起，原先分开的 `Default` 与 `Request Review` 合并为 `Request Review`，具体行为也受沙箱可用性影响，见[版本说明](https://antigravity.google/docs/agent-settings/#permission-settings)。

## 本机核对

2026 年 12 月 4 日在 macOS 桌面端，经 `Settings → General → Permissions → This computer` 将预设从 `Default` 切为 `Turbo` 后，设置页显示 `This computer Turbo`。关掉设置页回到原已打开的一个本机项目新会话页，输入区随即显示 `Turbo`。这次只核对了界面显示，未发送消息、运行命令或测试所有项目，也未记录客户端版本号。
