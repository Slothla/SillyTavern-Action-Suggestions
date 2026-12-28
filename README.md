# 回复推荐（SlothTale）· SillyTavern 扩展

让模型在每条回复末尾顺手写 3～5 条你能直接发出去的下一条输入：动作、台词都可以，各条走不同方向。推荐不显示在正文里，而是变成正文下面的按钮；点一下就填进输入框，改完再发。

- **跟着你的人称**：默认看你最近几条输入，判断你是「我 → 你」「我 → 她/他」还是第三人称，推荐照这个写；猜错了可以固定一种。
- **不额外发请求**：推荐跟主回复一起写出来，按次计费也不多花一次。代价是每条回复会长几行。
- **不占上下文**：推荐块存在聊天记录里，但发给模型的历史里会删掉，不会越攒越长。
- **只在需要的时候带指令**：正常发送、重新生成、滑动换一条时带；后台总结、代写（Impersonate）、继续写（Continue）不带。
- 不依赖其他扩展。

做法来自 [SlothTale](https://slothtale.com) 的「回复推荐」功能（以前叫「行动推荐」）。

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

酒馆顶栏「扩展」→ 找到「回复推荐（SlothTale）」：

- 勾上「在最新回复下显示回复推荐」就开了，取消就关了。
- 「推荐用什么人称写」默认「跟着我的写法」，也可以固定成「我 → 你」「我 → 她/他」或「第三人称」。
- 下面是发给模型的指令，可以按自己的卡改（比如要几条、要什么口吻）。改坏了点「恢复默认指令」。

开了以后发一条消息，最新回复下面就会出现推荐按钮。

从 0.1.0 升级：没改过指令的，会自动换成新的默认指令；改过的保持原样，想用新写法就点「恢复默认指令」。

## 说明

- 推荐块的格式是 `<!--sloth-actions` 和 `-->` 各占一行，中间一行一条。模型没按格式写的那一轮就没有按钮，正文照常显示。
- 关掉以后，旧回复里的推荐块照样不显示、照样不发给模型。
- 测试环境：SillyTavern 1.20.1，Chat Completion（OpenAI 兼容接口），流式和非流式都测过。Text Completion 和群聊没测；群聊里人称说明不写具体角色名。

---

## English

Reply Suggestions for SillyTavern (formerly Action Suggestions): the model appends 3–5 ready-to-send next inputs (actions or lines of dialogue, each going a different direction) to each reply inside a hidden `<!--sloth-actions … -->` block. The block is hidden from the message and turned into buttons under the latest reply; clicking one fills the input box so you can edit before sending. No extra API request, and the block is removed from the chat history sent to the model. Suggestions follow your own point of view (I → you, I → she/he, or third person), guessed from your last few inputs or fixed in the settings. The instruction is only added for normal sends, regenerations and swipes (not for quiet prompts, impersonation or continue).

Install: Extensions → Install extension → `https://github.com/Slothla/SillyTavern-Action-Suggestions`, then reload. Toggle, pick the point of view and edit the instruction under Extensions → 回复推荐（SlothTale）.

Tested on SillyTavern 1.20.1 with Chat Completion (OpenAI-compatible), streaming and non-streaming. MIT License.
