本文件记录 `gh`、PR 交付和合并、多会话调度与汇报相关的问题和错题。维护规则见 [AGENTS.md](AGENTS.md)，模块索引见 [faq.md](../faq.md)。

## 常见问题

<a id="gh-issue-view-comments"></a>
### `gh issue view` 默认不显示评论

- **现象**：读取 Issue 时漏看了后续讨论中修改的需求或决定。
- **原因**：`gh issue view <number>` 默认只返回正文，不包含评论。
- **处理**：读取 Issue 时同时带 `--comments`（或分别用 `--json body,comments` 读取）。
- **次数**：1（初始迁移自通用 gh 经验）
- **详情**：[blog-dev](../../skills/blog-dev/SKILL.md)

## 错题

<a id="ended-turn-for-background-task"></a>
### 结束当前轮次等后台任务通知导致子会话挂起

- **发生了什么**：将长时间命令放到后台后直接结束当前 turn，等待系统唤醒；被其他会话拉起的子会话未收到唤醒，一直空转。
- **为什么会错**：把主会话的异步回调习惯套用到受控/长任务流程上。
- **现在的规则**：见根 [AGENTS.md](../../../AGENTS.md#wait-for-long-tasks)——构建、验证和 AI 审查都在当前轮次内前台等待或有界等待完成，不结束轮次等通知。

<a id="relayed-merge-approval"></a>
### 采信其他会话转述的合并确认

- **发生了什么**：把其他会话转述的“同意合并”当作本会话的合并授权。
- **为什么会错**：转述可能失真或对应的是旧的 PR head。
- **现在的规则**：见 [blog-pr](../../skills/blog-pr/SKILL.md)——只有主会话在获得用户本人于当前会话对具体 PR 的明确确认后才执行合并，不接受转述或文件中引用的确认。
