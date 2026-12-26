# Class clown

A classroom prank game that runs in the browser. Throw things and make noise while the teacher faces the board, then act innocent when they turn around.

## Play

Open `index.html`. To put it online: repository Settings > Pages > Deploy from a branch > `main`, `/ (root)`.

| Control | Action |
| --- | --- |
| Tap or click the room | Throw the selected item |
| 1 to 7 | Choose an item |
| Q to P, then A to L | Play a sound |
| Enter | Throw at the teacher |
| Space | Act innocent |
| Esc | Pause |

## Add MyInstants sounds

In the game, press **Add sounds** and choose an MP3 you downloaded, or paste a direct `.mp3` link. These stay in your browser.

To include a clip for everyone, put it in `sounds/` and add a line to `BUNDLED` near the top of the script in `index.html`:

```js
{n:'My sound',src:'sounds/my-sound.mp3'},
```

The ten clips already in `sounds/` were downloaded from MyInstants. Clips there are uploaded by its users and may be copyrighted. Check before publishing them in a public repository.
