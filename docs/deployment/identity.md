# Identity and authorization {#identity}

Two readers search the same page for `night sky` and find *Night sky atlas*. One can open the full text. The other sees only a description. Suppose the library requires an active borrowing card to read this book online.

The service has two questions to answer.

1. **Who made this request?** Verifying the signed-in identity is **authentication**.
2. **May this reader open this book?** Applying the borrowing rules and checking the card is **authorization**.

Both readers use the same application. Its **service identity** is the same for both requests. Applying different permissions requires knowing the **user identity** represented by each request.

## How does the app demonstrate access? {#credentials}

Suppose the library gives the reading app an **API key**. If both requests carry that same key, the library can recognize the app. The key alone cannot tell it whose borrowing history to return.

Now a reader wants to see their own history in the app. The library can issue a time-limited credential allowing the app to read those records on the reader's behalf. This is one use of an **access token**.

The borrowing service checks validity, whether it is the intended recipient (**audience**) and which operations are allowed (**scope**). It must also limit which records it returns.

::: details Are bearer tokens and access tokens different credentials?
One credential can fit both descriptions. An access token grants access to resources. [Bearer](https://www.rfc-editor.org/rfc/rfc6750.html#section-1.2) describes how it is used. Possession of a valid token suffices within its limits, without separate proof of possession of a key. Keep it out of logs and public links.
:::

## Why ask for permission after sign-in? {#oauth}

Suppose the reader just signed in to the library website and can open the reading app without typing a password again. Reusing a sign-in session across applications is **single sign-on (SSO)**. The app can verify the reader’s identity using an ID token from [OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html#Introduction).

The reader may never have allowed this app to view their borrowing history. How can it obtain that limited permission without handling their password? [OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.1) provides a framework for authorization.

Follow an authorization code flow for a reading app with a backend.

1. The reader selects “View borrowing history.” The app sends the browser to the library's authorization server and requests permission to read the records.
2. The server confirms the reader's identity and decides based on existing grants, policy or the reader's choice.
3. On approval, the browser returns to an address the app registered earlier, carrying a short-lived authorization code.
4. The app's backend exchanges the code for an access token, then presents it to the borrowing API to request records.

Two addresses play different roles. The **redirect URI** (callback URL) receives the code in step 3. The borrowing API endpoint supplies the data in step 4.

::: details When does the app register its callback address?
During OAuth client registration the app registers permitted callback addresses and receives a public client ID. A backend capable of keeping a secret may also authenticate to the authorization server with a client secret. Scripts distributed to browsers cannot keep a shared secret confidential.

This example covers responsibilities. See [OAuth security best practices](https://www.rfc-editor.org/rfc/rfc9700.html) for protocol safeguards.
:::

## Where should a secret live? {#secrets}

Suppose the library gives the app a client secret. Putting it in the script downloaded by every reader would let anyone read it. The backend can instead obtain it at startup through a controlled channel, such as an environment variable supplied by the host.

[Secret management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) also governs who can read, rotate and revoke credentials. Keep secrets out of source code, images and logs.

The same borrowing rules apply when a chat assistant replaces the search box. Even an assistant that can call the search tool may use only the content available to the current reader.
