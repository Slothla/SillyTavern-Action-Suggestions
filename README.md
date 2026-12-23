# 行动推荐（SlothTale）· SillyTavern 扩展

让模型在每条回复末尾顺手写 3～5 条「下一步可以做什么」。建议不显示在正文里，而是变成正文下面的按钮；点一下就填进输入框，改完再发。

- **不额外发请求**：建议跟主回复一起写出来，按次计费也不多花一次。代价是每条回复会长几行。
- **不占上下文**：建议块存在聊天记录里，但发给模型的历史里会删掉，不会越攒越长。
- **只在需要的时候带指令**：正常发送、重新生成、滑动换一条时带；后台总结、代写（Impersonate）、继续写（Continue）不带。
- 不依赖其他扩展。

做法来自 [SlothTale](https://slothtale.com) 的「行动推荐」功能。

## 安装

**方法一：贴网址（推荐）**

酒馆顶栏「扩展」（叠起来的方块图标）→「Install extension」→ 贴下面的地址 → 安装 → 刷新页面。

```
https://github.com/Slothla/SillyTavern-Action-Suggestions
```

**方法二：放文件夹**

1. 下载这个仓库（Code → Download ZIP），解压。
2. 把解压出来的文件夹放进酒馆目录下的 `data/default-user/extensions/`。如果你登录的不是默认用户，把 `default-user` 换成你的用户名。
3. 刷新酒馆页面。

## 使用

酒馆顶栏「扩展」→ 找到「行动推荐（SlothTale）」：

- 勾上「在最新回复下显示下一步建议」就开了，取消就关了。
- 下面是发给模型的指令，可以按自己的卡改（比如要几条、要什么口吻）。改坏了点「恢复默认指令」。

开了以后发一条消息，最新回复下面就会出现建议按钮。

## 说明

- 建议块的格式是 `<!--sloth-actions` 和 `-->` 各占一行，中间一行一条。模型没按格式写的那一轮就没有按钮，正文照常显示。
- 关掉以后，旧回复里的建议块照样不显示、照样不发给模型。
- 测试环境：SillyTavern 1.20.1，Chat Completion（OpenAI 兼容接口），流式和非流式都测过。Text Completion 和群聊没测。

---

## English

Action Suggestions for SillyTavern: the model appends 3–5 "what you could do next" lines to each reply inside a hidden `<!--sloth-actions … -->` block. The block is hidden from the message and turned into buttons under the latest reply; clicking one fills the input box so you can edit before sending. No extra API request, and the block is removed from the chat history sent to the model. The instruction is only added for normal sends, regenerations and swipes (not for quiet prompts, impersonation or continue).

Install: Extensions → Install extension → `https://github.com/Slothla/SillyTavern-Action-Suggestions`, then reload. Toggle and edit the instruction under Extensions → 行动推荐（SlothTale）.

Tested on SillyTavern 1.20.1 with Chat Completion (OpenAI-compatible), streaming and non-streaming. MIT License.
