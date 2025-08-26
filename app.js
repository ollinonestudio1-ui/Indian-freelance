// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyDjga3bWYXVK8eyL3CwOv7SoSibkqRz1H0",
  authDomain: "indian-freelance.firebaseapp.com",
  projectId: "indian-freelance",
  storageBucket: "indian-freelance.appspot.com",
  messagingSenderId: "559622715457",
  appId: "1:559622715457:web:672a9206f3168af5ffeec0"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

// DOM elements
const profilePicInput = document.getElementById("profilePic");
const profilePreview = document.getElementById("profilePreview");
const formTitle = document.getElementById("formTitle");

let isLogin = true;

// Profile preview
profilePicInput.addEventListener("change", function() {
  const file = this.files[0];
  if(file){
    const reader = new FileReader();
    reader.onload = function(e){ profilePreview.src = e.target.result; }
    reader.readAsDataURL(file);
  }
});

// Switch login/signup
function switchForm(){
  isLogin = !isLogin;
  formTitle.innerText = isLogin ? "Login" : "Signup";
}

// Login/Signup function
async function submitForm(){
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const name = document.getElementById("name") ? document.getElementById("name").value : "";
  try{
    let userCredential;
    if(isLogin){
      userCredential = await auth.signInWithEmailAndPassword(email,password);
    } else {
      userCredential = await auth.createUserWithEmailAndPassword(email,password);
      const uid = userCredential.user.uid;
      let photoURL = "";
      if(profilePicInput.files[0]){
        const storageRef = storage.ref(`profiles/${uid}`);
        await storageRef.put(profilePicInput.files[0]);
        photoURL = await storageRef.getDownloadURL();
      }
      await db.collection("users").doc(uid).set({
        name: name,
        email: email,
        photoURL: photoURL
      });
    }
    localStorage.setItem("uid",userCredential.user.uid);
    window.location.href="dashboard.html";
  } catch(e){
    alert(e.message);
  }
}

// Logout
function logout(){
  auth.signOut().then(()=>{
    localStorage.removeItem("uid");
    window.location.href="index.html";
  });
}

// Load profile on profile page
async function loadProfile(){
  const uid = localStorage.getItem("uid");
  if(!uid) return;
  const doc = await db.collection("users").doc(uid).get();
  if(doc.exists){
    document.getElementById("profileName").value = doc.data().name || "";
    document.getElementById("profileBio").value = doc.data().bio || "";
    if(doc.data().photoURL) profilePreview.src = doc.data().photoURL;
  }
}

// Save profile updates
async function saveProfile(){
  const uid = localStorage.getItem("uid");
  const name = document.getElementById("profileName").value;
  const bio = document.getElementById("profileBio").value;
  let photoURL = profilePreview.src;
  if(profilePicInput.files[0]){
    const storageRef = storage.ref(`profiles/${uid}`);
    await storageRef.put(profilePicInput.files[0]);
    photoURL = await storageRef.getDownloadURL();
  }
  await db.collection("users").doc(uid).update({
    name: name,
    bio: bio,
    photoURL: photoURL
  });
  alert("Profile updated!");
}

// Load gigs for dashboard
async function loadGigs(){
  const uid = localStorage.getItem("uid");
  const snapshot = await db.collection("gigs").where("userId","==",uid).get();
  const list = document.getElementById("gigsList");
  if(list){
    list.innerHTML="";
    snapshot.forEach(doc=>{
      list.innerHTML += `<li class="card">${doc.data().title}</li>`;
    });
  }
}

// Add new gig
async function addGig(){
  const title = document.getElementById("gigTitle").value;
  if(!title) return alert("Enter gig title");
  const uid = localStorage.getItem("uid");
  const userDoc = await db.collection("users").doc(uid).get();
  await db.collection("gigs").add({
    title: title,
    userId: uid,
    userName: userDoc.data().name || "Anonymous",
    timestamp: new Date()
  });
  loadGigs();
  document.getElementById("gigTitle").value = "";
}