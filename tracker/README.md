# Tracker

Karta där kollegor ser varandras bilar i 3D, med chatt, bilder, samtal med bild, mötesrum, komradio och larm. Hela appen ligger i `index.html`. Utan Firebase-uppgifter körs den i demoläge.

## Koppla in Firebase

1. Skapa ett projekt på console.firebase.google.com.
2. Skapa en Realtime Database (Europa).
3. Slå på Authentication > Sign-in method > Email/Password.
4. Klistra in `firebase-regler.json` under databasens flik Regler och publicera. Gör det innan appen kopplas in.
5. Lägg till en webbapp i projektet och fyll i `FIREBASE` överst i `index.html`.
6. Öppna appen direkt och skapa administratörskontot. Det första kontot blir administratör.
7. Skapa kollegornas konton under Inställningar > Användare.
