// ============================================================
//  Firebase-konfigurasjon
// ============================================================
//
//  Dette er samme Firebase-prosjekt som «Del din glede»-veggen
//  på bryllupssiden. Bettene lagres i en egen collection
//  ("babybett"), så de blandes ikke med noe annet.
//
//  Firebase-konfigurasjonen er ment å ligge åpent i frontend –
//  den er ikke en hemmelighet. Tilgangen styres av Firestore
//  sine sikkerhetsregler (se README.md).
//
//  Vil du bruke et ANNET Firebase-prosjekt? Bytt ut verdiene
//  under med din egen config fra Firebase Console →
//  Project settings → "Your apps".
// ============================================================

window.BABYBETT_CONFIG = {
  firebaseConfig: {
    apiKey: "AIzaSyB1k39b9Xj7wUjK-U0rBIxF2uFZ1D2twMc",
    authDomain: "bryllup-herman-og-ingrid.firebaseapp.com",
    projectId: "bryllup-herman-og-ingrid",
    storageBucket: "bryllup-herman-og-ingrid.firebasestorage.app",
    messagingSenderId: "811626523185",
    appId: "1:811626523185:web:8f1624fdebe1f3feb50310",
  },

  // Navnet på Firestore-collection der bettene lagres.
  collectionName: "babybett",
};
