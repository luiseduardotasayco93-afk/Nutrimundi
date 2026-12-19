// =====================================================================
// CONFIGURACIÓN FIREBASE FIRESTORE PARA EL FORO REAL DE NUTRIMUNDI
// =====================================================================
// 1. Crea un proyecto gratis en https://console.firebase.google.com/
// 2. Activa Cloud Firestore (modo producción) y pega las reglas de firestore.rules
// 3. Agrega una App Web y copia tus credenciales abajo.
// 4. Cambia enabled: true.
//
// Mientras enabled sea false, Nutrimundi funciona en "Modo Demo Local"
// guardando los hilos en localStorage de este navegador.

window.NUTRIMUNDI_FIREBASE = {
  enabled: false,
  config: {
    apiKey: "TU_API_KEY",
    authDomain: "tu-proyecto.firebaseapp.com",
    projectId: "tu-proyecto",
    storageBucket: "tu-proyecto.firebasestorage.app",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:xxxxxxxxxxxx"
  },
  collectionName: "nutrimundi_foro_hilos"
};
