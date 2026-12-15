---
title: 新 Mac 怎么设置插电熄屏后不睡眠？
slug: mac-prevent-sleep-on-ac
date: 2026-12-15
lastmod: 2026-12-15
lang: zh
topic: "工程实践"
summary: 台式机去「能源」，MacBook 去「电池」里的「选项」。也可以把文中的提示词交给 AI 来设置。
tags: [MacBook, Mac mini, Mac Pro, macOS, 新机初始化, 息屏, 休眠, pmset]
draft: false
---

我离开电脑时，希望屏幕灭了，后台任务还能继续跑。插电防睡眠，是我换新 Mac 时必查的一项。

这项设置只管 Mac 插电时因闲置自动睡眠，不涵盖[合盖或主动选择睡眠](https://support.apple.com/zh-cn/guide/mac-help/mh10330/mac)。下面两种做法任选一种就行。

## 自己设置

按你的机型对照下表打开对应的[睡眠和唤醒设置](https://support.apple.com/zh-cn/guide/mac-help/mchle41a6ccd/mac)，原本开着就不用动。

| 机型 | 系统设置入口与开关 |
| --- | --- |
| Mac mini、Mac Pro 等台式机 | 「系统设置」→「能源」，打开「显示器关闭时，防止自动进入睡眠」（找不到可试搜「[能耗](https://support.apple.com/zh-cn/guide/mac-help/mchlp1168/mac)」） |
| MacBook（Pro、Air） | 「系统设置」→「电池」→「选项」，打开「使用电源适配器供电且显示器关闭时，防止自动进入睡眠」 |

熄屏时间在「系统设置」→「锁屏」单独设置，不用延长亮屏时间。用电池时保持原设置。

想核对的话可以在终端运行只读命令 `pmset -g custom`。我这台 MacBook 本来就符合要求，`AC Power`（插电）下查到的是这两个值。

- `sleep 0` 表示插电时，闲置的 Mac 不会自动睡眠。
- `displaysleep 10` 只是本机闲置 10 分钟熄屏的例子，按习惯设就行。

## 把这段提示词复制给 AI

电脑上把鼠标移到代码块，或者手机轻点一下，右上角就会出现「复制」按钮。点一下复制，把提示词发给能在这台 Mac 上运行命令的 AI 就行。

需要管理员授权时，只在自己 Mac 的系统授权窗口或本机终端里输密码，别把密码贴进 AI 聊天框。

```text {linenos=false}
检查并设置插电防睡眠。
1. 先运行命令读取当前配置
pmset -g custom
只看 AC Power 下独立的 sleep 字段，
别和 displaysleep、disksleep 混淆。
已是 0 就不改，缺值或不确定先停下说明。

2. 确认 sleep 非 0 后请求管理员授权，
禁止索要密码，也禁止往聊天里发密码。
拿到本机授权后只执行
sudo pmset -c sleep 0
熄屏、锁屏、合盖、电池等设置都别动。
无权限或授权失败时，说明没有改动，
并给出「系统设置」里的手动路径。

3. 改后再运行一次命令复核
pmset -g custom
核对 AC Power 下 sleep 前后的值并报告，
确认 displaysleep 没变。
未执行、失败或未复核成功都别报完成。
```
