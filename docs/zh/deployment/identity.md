# 身份与授权 {#identity}

两位读者在同一个网页搜索 `night sky`，都看到了 *Night sky atlas*。第一位点开后能读全文，第二位只能看简介。假设这本书的全文只对持有有效借阅证的读者开放。

这时，服务需要回答两个问题。

1. **这次请求来自谁？** 服务先核实登录身份。这一步叫认证（Authentication）。
2. **这位读者可以读这本书吗？** 服务根据借阅证状态和这本书的规则作决定。这一步叫授权（Authorization）。

两人使用的阅读应用相同，应用向图书馆证明的身份（Service Identity）也相同。要区分两位读者的权限，还需要知道这次请求代表的用户身份（User Identity）。

## 应用怎样证明它有权访问？ {#credentials}

假设图书馆给阅读应用分配了一把 **API Key**。如果两位读者的请求都带着同一把 Key，图书馆能识别应用，却无法只凭这把 Key 决定应该返回谁的借阅记录。

现在读者想在应用里查看自己的借阅记录。图书馆可以发给应用一份有期限的访问凭据，允许它代表这位读者读取记录。这就是 **Access Token** 的一种用途。

收到请求时，借阅服务要检查这份凭据是否有效、是否发给自己（Audience）、允许执行什么操作（Scope）。即使允许读取记录，服务仍要限制返回哪些记录。

::: details Bearer Token 和 Access Token 是两种凭据吗？
同一份凭据可以同时符合两个描述。Access Token 说明它用来访问资源。[Bearer](https://www.rfc-editor.org/rfc/rfc6750.html#section-1.2) 说明它的使用方式。持有者出示有效凭据就能在许可范围内使用，无需额外证明自己持有某把密钥。因此要避免把它写进日志或公开链接。
:::

## 已经登录，为什么还要授权？ {#oauth}

假设读者刚在图书馆网站登录过，打开阅读应用时没有再次输入密码。这种复用登录状态的体验叫 **SSO（单点登录）**。应用可通过 [OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html#Introduction) 提供的 ID Token 验证登录者身份。

但读者可能从来没有允许这个应用查看自己的借阅记录。应用怎样在不接触读者密码的情况下获得这项有限权限？[OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.1) 提供了一套授权机制。

以有后端的阅读应用为例，追踪一次授权码流程。

1. 读者点击「查看借阅记录」。应用引导浏览器前往图书馆的授权服务，说明想读取什么。
2. 授权服务确认读者身份，依据既有授权、策略或读者这次的选择决定是否允许。
3. 如果获准，浏览器回到应用事先登记的地址，带回一个短期授权码。
4. 应用后端用授权码换取 Access Token，随后拿它向借阅 API 请求记录。

这里有两个容易混淆的地址。**回调地址（Redirect URI 或 Callback URL）** 接收第 3 步返回的授权码。借阅 API 的地址则是第 4 步用来取数据的地方。

::: details 应用何时登记回调地址？
在 OAuth Client Registration 阶段，应用登记允许的回调地址，并获得公开标识 Client ID。能够保密的后端还可以用 Client Secret 向授权服务证明应用身份。浏览器下载的脚本无法保守共享密钥。

这个例子只说明各方职责，协议的安全要求见 [OAuth 安全最佳实践](https://www.rfc-editor.org/rfc/rfc9700.html)。
:::

## 密钥应该放在哪里？ {#secrets}

假设图书馆给阅读应用分配了一个 Client Secret。如果把它写进每位读者都会下载的网页脚本，拿到脚本的人就能读到它。可以让后端在启动时单独取得密钥，例如由运行环境通过环境变量传入。

[Secret Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) 还要决定谁能读取密钥、怎样更新和撤销它。源码、镜像和日志里都应避免保留密钥。

回到两位读者。即使把搜索框换成聊天助手，借阅规则仍然适用。助手能调用搜索工具，也只有权使用当前读者可以访问的内容。
