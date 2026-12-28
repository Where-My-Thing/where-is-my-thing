# Switch on Google Drive sync

Every website that uses Google Drive needs its own free **client ID** from Google. The owner of the website creates it once. Visitors only click **Connect Google Drive**.

1. Open the [Google Cloud console](https://console.cloud.google.com/projectcreate) and create a project, for example `where-is-my-thing`.
2. Open the [Google Drive API page](https://console.cloud.google.com/apis/library/drive.googleapis.com) and click **Enable**.
3. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview) and click **Get started**. Enter the app name and a support email, choose **External**, and finish. Visitors can see the support email when they connect.
4. Under **Data access**, click **Add or remove scopes** and add `https://www.googleapis.com/auth/drive.appdata`.
5. Under **Clients**, create a client of the type **Web application**. Under **Authorized JavaScript origins**, add the address of your website without a path, such as `https://YOUR-NAME.github.io`. For testing on your computer, also add `http://localhost:8000`.
6. Copy the **client ID**, which ends in `.apps.googleusercontent.com`, into `config.js`. You do not need the client secret. Never publish it.
7. Under **Audience**, click **Publish app**. Until then, only the test users that you list there can connect.

## How it works

- The plan and photos go to the [app data folder](https://developers.google.com/workspace/drive/api/guides/appdata), a hidden folder in the visitor's own Drive that only this app can open.
- Each room, rack and item has a time stamp. When two devices changed the same one, the newest change wins.
- The first time a device connects and both sides already have a plan, the app asks which one to keep.
- Google's access key lasts about an hour. After that, the app asks for one tap to continue.
