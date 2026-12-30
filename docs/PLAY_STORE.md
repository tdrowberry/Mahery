# Releasing Mahery on Google Play

Requirements checked on December 30, 2026. The links go to Google's own pages, which win if they differ.

## Steps only Tyler can do

### 1. Open the developer account
- [Register for Play Console](https://support.google.com/googleplay/android-developer/answer/6112435): one-time US$25, 18 or older, a government ID, and for a personal account a check on a real Android phone.
- **Personal accounts opened after November 13, 2023 must run a closed test before going public**: [at least 12 testers, opted in for 14 days in a row](https://support.google.com/googleplay/android-developer/answer/14151465). Then apply for production; the review usually takes up to 7 days. Start finding testers early, because this is the longest wait.

### 2. Make the upload key
Run this once, on your own computer, outside the Mahery folder. It asks you to choose a password. (`keytool` comes with Android Studio, in its `jbr/bin` folder.)

```
keytool -genkeypair -v -keystore mahery-upload.jks -alias mahery-upload -keyalg RSA -keysize 4096 -validity 10000
```

- Keep the file and its password in a password manager or another safe backup. Never commit, email or paste them.
- Copy `android/keystore.properties.example` to `android/keystore.properties` and fill it in. Git ignores the copy.
- Google holds the final signing key itself. If the upload key is lost, [Play Console can reset it](https://support.google.com/googleplay/android-developer/answer/9842756).

### 3. Build and upload
Needs Node, Android Studio's SDK (platform 36) and JDK 21.

```
npm install
npm run android:release
```

This prints the path of the `.aab` file to upload. For every later upload, first raise `version` in `package.json`: Google refuses a version it has already seen. 1.2.3 becomes version code 10203.

### 4. Set the price before the first public release
- Set up a payments profile in Play Console, then the price.
- **Do not publish it as free first.** [A free app can never become paid](https://support.google.com/googleplay/android-developer/answer/6334373); it would need a new app under a new package name.
- The package name `com.tdrowberry.mahery` is also permanent after the first upload.

### 5. Put a privacy policy online
[Required even when an app collects nothing](https://support.google.com/googleplay/android-developer/answer/9859455), as a public web page linked in Play Console and available in the game. The game already has the wording under Terms, "Your Progress, Data, and Privacy". The page needs a contact address you are happy to make public.

### 6. Answer the App content questions
Suggested answers, from what the code does today. You are the one declaring them, so read each one:

| Question | Suggested answer |
|---|---|
| Ads | None |
| Sign-in needed | No, everything is open |
| Target audience | 13 and over, as the Terms say |
| Content rating | Fantasy violence. Answer from the finished story, not from this table |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) | No accounts, ads or analytics. The one outside request is for Google Fonts, which shows Google the player's IP address. Putting the fonts inside the app would remove it |

### 7. Fill in the store listing
[Google's sizes](https://support.google.com/googleplay/android-developer/answer/9866151): a 512×512 PNG icon, a 1024×500 feature graphic with no transparency, and 2 to 8 screenshots. To be eligible for the larger game promotions, use at least three at 1920×1080 or bigger showing real play. Take these after the new videos are in.

## Requirements the app already meets

- New apps [must target Android 16 (API 36)](https://support.google.com/googleplay/android-developer/answer/11926878). Mahery does.
- It builds as an app bundle (`.aab`), and contains no native libraries, so the 16 KB page rule does not affect it.
- Google's [AI content policy](https://support.google.com/googleplay/android-developer/answer/14094294) is about apps that generate content while running. Mahery only ships finished art.

## Making the download smaller

The web build is 341 MB: 243 MB of film clips, 53 MB of fighter art, 26 MB of music, the rest small. That fits [Google's 500 MB limit](https://support.google.com/googleplay/android-developer/answer/9859372), but over 200 MB players on mobile data see a warning about the size when they install.

| Option | Saves about | Cost |
|---|---|---|
| **A. Re-encode the clips** (H.264, CRF 24, same size and frame rate) | 150 MB | A slight loss of fine detail |
| B. The same, gentler (CRF 21) | 107 MB | Less loss, but still over 200 MB |
| C. Music from 192 to 128 kbps | 9 MB | Slight; worth a listen on headphones |
| D. Download later chapters after install (Play Asset Delivery) | Most of the film | Native code, and a wait or failure in the middle of the story |

Recommended: **A and C, for a download of roughly 190 MB, done once when the new videos are final.** Encoding again from already compressed clips loses quality each time, so keep the originals and encode from those. New clips change the total, so measure again then.

The clip figures are estimates from the first 3 seconds of 10 of the 190 clips: they came out at 38% (CRF 24) and 56% (CRF 21) of their present size.
