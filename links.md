# SES Social Media API Endpoints

## Base

- **HTTP origin:** `http://10.0.10.42:8080`  
  (or same host as the app; HTTPS uses same origin)
- **WebSocket:** `ws://10.0.10.42:8080/SES/WebLiveChat`
- **Auth:** session cookies (`credentials: "include"`)

> **Note:** All channels use `/SES/app/SocialMedia/{channel}/…`.

---

## WhatsApp

Base path: `/SES/app/SocialMedia/whatsapp`

| Purpose | Method | Endpoint |
|---|---|---|
| Queue + assigned chats | `POST` | `/SES/app/SocialMedia/whatsapp/getQueueNAssignedChats` |
| Load conversation | `POST` | `/SES/app/SocialMedia/whatsapp/loadConversationById` |
| Ticket list by chat | `POST` | `/SES/app/SocialMedia/whatsapp/getTicketListByChatId` |
| Create ticket review | `POST` | `/SES/app/SocialMedia/whatsapp/createTicketReviewByChatId` |
| Assign chat | `POST` | `/SES/app/SocialMedia/whatsapp/assignChat` |
| Transfer chat | `POST` | `/SES/app/SocialMedia/whatsapp/transferChat` |

### Full URLs (example host)

- `http://10.0.10.42:8080/SES/app/SocialMedia/whatsapp/getQueueNAssignedChats`
- `http://10.0.10.42:8080/SES/app/SocialMedia/whatsapp/loadConversationById`
- `http://10.0.10.42:8080/SES/app/SocialMedia/whatsapp/getTicketListByChatId`
- `http://10.0.10.42:8080/SES/app/SocialMedia/whatsapp/createTicketReviewByChatId`
- `http://10.0.10.42:8080/SES/app/SocialMedia/whatsapp/assignChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/whatsapp/transferChat`

---

## Messenger

Base path: `/SES/app/SocialMedia/messenger`

| Purpose | Method | Endpoint |
|---|---|---|
| Queue + assigned chats | `POST` | `/SES/app/SocialMedia/messenger/getQueueNAssignedChats` |
| Load conversation | `POST` | `/SES/app/SocialMedia/messenger/loadConversationById` |
| Ticket list by chat | `POST` | `/SES/app/SocialMedia/messenger/getTicketListByChatId` |
| Create ticket review | `POST` | `/SES/app/SocialMedia/messenger/createTicketReviewByChatId` |
| Assign chat | `POST` | `/SES/app/SocialMedia/messenger/assignChat` |
| Transfer chat | `POST` | `/SES/app/SocialMedia/messenger/transferChat` |
| Close chat | `POST` | `/SES/app/SocialMedia/messenger/closeChat` |
| Auto-assignment status | `POST` | `/SES/app/SocialMedia/messenger/getAutoAssignmentStatus` |
| Supervisor dashboard | `POST` | `/SES/app/SocialMedia/messenger/dashboard` |

### Full URLs (example host)

- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/getQueueNAssignedChats`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/loadConversationById`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/getTicketListByChatId`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/createTicketReviewByChatId`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/assignChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/transferChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/closeChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/getAutoAssignmentStatus`
- `http://10.0.10.42:8080/SES/app/SocialMedia/messenger/dashboard`

---

## Instagram Inbox

Base path: `/SES/app/SocialMedia/instagram-inbox`

| Purpose | Method | Endpoint |
|---|---|---|
| Queue + assigned chats | `POST` | `/SES/app/SocialMedia/instagram-inbox/getQueueNAssignedChats` |
| Load conversation | `POST` | `/SES/app/SocialMedia/instagram-inbox/loadConversationById` |
| Ticket list by chat | `POST` | `/SES/app/SocialMedia/instagram-inbox/getTicketListByChatId` |
| Create ticket review | `POST` | `/SES/app/SocialMedia/instagram-inbox/createTicketReviewByChatId` |
| Assign chat | `POST` | `/SES/app/SocialMedia/instagram-inbox/assignChat` |
| Transfer chat | `POST` | `/SES/app/SocialMedia/instagram-inbox/transferChat` |
| Close chat | `POST` | `/SES/app/SocialMedia/instagram-inbox/closeChat` |
| Auto-assignment status | `POST` | `/SES/app/SocialMedia/instagram-inbox/getAutoAssignmentStatus` |
| Supervisor dashboard | `POST` | `/SES/app/SocialMedia/instagram-inbox/dashboard` |

### Full URLs (example host)

- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/getQueueNAssignedChats`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/loadConversationById`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/getTicketListByChatId`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/createTicketReviewByChatId`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/assignChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/transferChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/closeChat`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/getAutoAssignmentStatus`
- `http://10.0.10.42:8080/SES/app/SocialMedia/instagram-inbox/dashboard`

---

## Facebook Posts

Base path: `/SES/SocialMedia/facebook`

| Purpose | Method | Endpoint |
|---|---|---|
| Queue + assigned posts | `POST` | `/SES/SocialMedia/facebook/getQueueNAssignedPosts` |
| Comments for a post | `POST` | `/SES/SocialMedia/facebook/loadCommentsByPostId` |
| Replies for a comment | `POST` | `/SES/SocialMedia/facebook/loadRepliesByCommentId` |

`loadCommentsByPostId` body:

```json
{ "postIndex": 0 }
```

`loadRepliesByCommentId` body:

```json
{ "commentIndex": 0 }
```

### Full URLs (example host)

- `http://10.0.10.42:8080/SES/SocialMedia/facebook/getQueueNAssignedPosts`
- `http://10.0.10.42:8080/SES/SocialMedia/facebook/loadCommentsByPostId`
- `http://10.0.10.42:8080/SES/SocialMedia/facebook/loadRepliesByCommentId`

---

## Instagram Posts

Base path: `/SES/SocialMedia/instagram`

| Purpose | Method | Endpoint |
|---|---|---|
| Queue + assigned posts | `POST` | `/SES/SocialMedia/instagram/getQueueNAssignedPosts` |
| Comments for a post | `POST` | `/SES/SocialMedia/instagram/loadCommentsByPostId` |
| Replies for a comment | `POST` | `/SES/SocialMedia/instagram/loadRepliesByCommentId` |

`getQueueNAssignedPosts` returns `queuePosts` with `postIndex`, `postId`, `imageURL`, `message`, `likesCount`, `commentCounts`, `sharesCount`, `postCreatedat`, `postType`.

`loadCommentsByPostId` body:

```json
{ "postIndex": 13 }
```

Response uses `PostComments` with `commentIndex`, `commentId`, `message`, `commentFrom`, `commenterName`, `likesCount`, `commentCreatedat`.

`loadRepliesByCommentId` body:

```json
{ "commentIndex": 18 }
```

Response uses `PostComments` with `replyIndex`, `replyId`, `reply`, `replyFrom`, `replierName`, `likesCount`, `replyCreatedat`.

### Full URLs (example host)

- `http://10.0.10.42:8080/SES/SocialMedia/instagram/getQueueNAssignedPosts`
- `http://10.0.10.42:8080/SES/SocialMedia/instagram/loadCommentsByPostId`
- `http://10.0.10.42:8080/SES/SocialMedia/instagram/loadRepliesByCommentId`