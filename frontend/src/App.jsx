import { useEffect, useMemo, useRef, useState } from "react";
import firebase from "firebase/compat/app";
import "firebase/compat/auth";
import { io } from "socket.io-client";
import "./App.css";
import Login from "./components/Login.jsx";
import Register from "./components/Register.jsx";
import Dashboard from "./components/Dashboard.jsx";
import LanguageSwitcher from "./components/LanguageSwitcher.jsx";
import Analytics from "./components/Analytics.jsx";
import FavoriteVets from "./components/FavoriteVets.jsx";

const API_BASE = import.meta.env.VITE_API_BASE || "";

const firebaseConfig = {
  apiKey: "AIzaSyB0juxoS1CgGXHYBclLfyqzj-STsK26Upw",
  authDomain: "dev2-tester.firebaseapp.com",
  projectId: "dev2-tester",
  storageBucket: "dev2-tester.firebasestorage.app",
  messagingSenderId: "1070500230100",
  appId: "1:1070500230100:web:f5130aaf875d12565b1c41"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();

// Configure test phone numbers for development
// These numbers will work without sending real SMS
auth.settings.appVerificationDisabledForTesting = true;

const PAYMENT_AMOUNT = 30;
const UPI_ID = "farmer@upi";

// Browser Notification Helper Functions
async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    console.log("This browser does not support notifications");
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
}

function showBrowserNotification(title, options = {}) {
  if (Notification.permission === "granted") {
    const notification = new Notification(title, {
      icon: "/vite.svg",
      badge: "/vite.svg",
      ...options
    });

    notification.onclick = () => {
      window.focus();
      notification.close();
    };
  }
}

function resolveMediaUrl(url) {
  if (!url) return "";
  if (url.startsWith("http") || url.startsWith("blob")) return url;
  return `${API_BASE}${url}`;
}

async function apiFetch(path, options) {
  try {
    const response = await fetch(`${API_BASE}${path}`, options);
    console.log(`API Response for ${path}:`, response.status, response.statusText);

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      const text = await response.text();
      console.error(`Non-JSON response for ${path}:`, text);
      throw new Error(
        `API returned non-JSON (${response.status}) for ${path}: ${text.slice(0, 120)}`
      );
    }

    const data = await response.json();
    console.log(`Parsed JSON for ${path}:`, data);
    return data;
  } catch (error) {
    console.error(`API fetch error for ${path}:`, error);
    throw error;
  }
}

function getPhoneFromIndexedDb() {
  return new Promise((resolve) => {
    const openReq = indexedDB.open("firebaseLocalStorageDb");
    openReq.onerror = () => resolve(null);
    openReq.onsuccess = () => {
      const db = openReq.result;
      const tx = db.transaction("firebaseLocalStorage", "readonly");
      const store = tx.objectStore("firebaseLocalStorage");
      const cursorReq = store.openCursor();
      cursorReq.onsuccess = (event) => {
        const cursor = event.target.result;
        if (cursor && cursor.value?.value?.phoneNumber) {
          resolve(cursor.value.value.phoneNumber);
          return;
        }
        if (!cursor) {
          resolve(null);
        }
      };
      cursorReq.onerror = () => resolve(null);
    };
  });
}

function getPhoneFromStorage() {
  // Fallback: try localStorage
  try {
    return localStorage.getItem("userPhone") || null;
  } catch {
    return null;
  }
}

function setPhoneToStorage(phone) {
  try {
    localStorage.setItem("userPhone", phone);
  } catch {
    // ignore
  }
}

function clearAllStorage() {
  try {
    localStorage.clear();
    indexedDB.deleteDatabase("firebaseLocalStorageDb");
  } catch {
    // ignore
  }
}

export default function App() {
  const [view, setView] = useState("loading");
  const [phone, setPhone] = useState("");
  const [user, setUser] = useState(null);

  const [loginPhone, setLoginPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpVisible, setOtpVisible] = useState(false);
  const [loginMsg, setLoginMsg] = useState("");
  const confirmationResultRef = useRef(null);

  const [registerStep, setRegisterStep] = useState(1);
  const [registerName, setRegisterName] = useState("");

  const [menuView, setMenuView] = useState("menu");
  const [notifications, setNotifications] = useState([]);
  const [currentPage, setCurrentPage] = useState(0);

  const [vetData, setVetData] = useState({});
  const [vetNameInput, setVetNameInput] = useState("");
  const [vetPhoneInput, setVetPhoneInput] = useState("");
  const [vetAddressInput, setVetAddressInput] = useState("");
  const [vetReasonInput, setVetReasonInput] = useState("");

  const [listData, setListData] = useState({ records: [], hasMore: false });
  const [paymentData, setPaymentData] = useState(null);
  const [pendingVerifications, setPendingVerifications] = useState([]);
  const [pendingPayment, setPendingPayment] = useState(null);
  const [highlightRequestId, setHighlightRequestId] = useState(null);
  const [singleVetRequest, setSingleVetRequest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false); // Fix double submission

  const [activeChat, setActiveChat] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const [uploadPreview, setUploadPreview] = useState("");
  const [currentRequestType, setCurrentRequestType] = useState(""); // Track if viewing pending or approved

  const socketRef = useRef(null);
  const paymentPollingRef = useRef(null);
  const activeChatRef = useRef(null);
  const didRestoreChatRef = useRef(false);

  const userRole = user?.role;

  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  useEffect(() => {
    const init = async () => {
      try {
        console.log("🔍 App init: checking for stored phone...");
        const indexedDbPhone = await getPhoneFromIndexedDb();
        const localStoragePhone = getPhoneFromStorage();
        console.log("🔍 IndexedDB phone:", indexedDbPhone);
        console.log("🔍 localStorage phone:", localStoragePhone);

        const storedPhone = indexedDbPhone || localStoragePhone;
        if (!storedPhone) {
          console.log("❌ No phone found, going to login");
          setView("login");
          return;
        }

        console.log("✅ Phone found:", storedPhone);
        setPhone(storedPhone);
        setPhoneToStorage(storedPhone); // Save to localStorage as fallback

        try {
          const me = await apiFetch(`/me?phone=${encodeURIComponent(storedPhone)}`);
          console.log("🔍 User data from /me:", me);

          if (!me.loggedIn || me.step !== "completed") {
            console.log("❌ User not completed, going to register");
            setView("register");
            return;
          }
          console.log("✅ User completed, going to dashboard");
          setUser(me);
          setView("dashboard");

          // Request notification permission
          requestNotificationPermission();
        } catch (apiError) {
          console.error("❌ API Error during init:", apiError);
          // If API fails, still show login instead of staying on loading
          setView("login");
        }
      } catch (error) {
        console.error("❌ Init error:", error);
        setView("login");
      }
    };

    // Set a timeout to prevent infinite loading
    const timeout = setTimeout(() => {
      console.warn("⚠️ Init timeout - forcing login view");
      setView("login");
    }, 10000); // 10 second timeout

    init().finally(() => clearTimeout(timeout));
  }, []);

  // Fallback: if we're on dashboard but user is null, try to reload
  useEffect(() => {
    if (view === "dashboard" && !user && phone) {
      const reloadUser = async () => {
        try {
          const me = await apiFetch(`/me?phone=${encodeURIComponent(phone)}`);
          if (me.loggedIn && me.step === "completed") {
            setUser(me);
          }
        } catch (e) {
          console.error("Failed to reload user:", e);
        }
      };
      reloadUser();
    }
  }, [view, user, phone]);

  useEffect(() => {
    // Restore last opened chat after refresh
    if (didRestoreChatRef.current) return;
    if (view !== "dashboard" || !phone) return;
    didRestoreChatRef.current = true;

    const last = localStorage.getItem("lastChatRequestId");
    if (last) {
      openChat(last);
    }
  }, [view, phone]);

  useEffect(() => {
    if (view !== "dashboard" || !phone) return;

    const socket = io(API_BASE);
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join", phone);
    });

    socket.on("notification", (data) => {
      setNotifications((prev) => [{ ...data, id: Date.now() }, ...prev]);

      // Show browser notification
      showBrowserNotification("🔔 New Notification", {
        body: data.message || "You have a new update",
        tag: data.type
      });

      if ((data.type === "payment_request" || data.type === "payment") && userRole === "Farmer") {
        showPaymentUpload(data.requestId || data.data?.requestId);
      }
      if (data.type === "payment_screenshot") {
        showPaymentVerification(data.requestId || data.data?.requestId);
      }
      if (data.type === "chat_active") {
        openChat(data.requestId || data.data?.requestId);
      }
    });

    socket.on("chat_message", (data) => {
      const currentChat = activeChatRef.current;
      if (currentChat && currentChat.requestId === data.requestId) {
        loadChatMessages(data.requestId);
      } else {
        // Show notification for new message if not in that chat
        showBrowserNotification("💬 New Message", {
          body: "You have a new chat message",
          tag: "chat_message"
        });
      }
    });

    socket.on("chat_ended", (data) => {
      const currentChat = activeChatRef.current;
      if (currentChat && currentChat.requestId === data.requestId) {
        setMenuView("chat_summary");
        localStorage.removeItem("lastChatRequestId");
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [view, phone, userRole]);

  useEffect(() => {
    return () => {
      if (paymentPollingRef.current) {
        clearTimeout(paymentPollingRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (view !== "dashboard" || menuView !== "menu" || userRole !== "Farmer") return;
    apiFetch(`/farmer-pending-payments?phone=${encodeURIComponent(phone)}`).then((data) => {
      if (data?.hasPending) {
        setPendingPayment(data);
      } else {
        setPendingPayment(null);
      }
    });
  }, [view, menuView, userRole, phone]);





  async function checkUser() {
    if (!loginPhone) return alert("Enter phone number");
    setLoginMsg("Sending OTP...");

    try {
      // Initialize reCAPTCHA verifier
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier(
          "recaptcha-container",
          {
            size: "invisible",
            callback: () => {
              console.log("reCAPTCHA solved");
            }
          }
        );
      }

      const appVerifier = window.recaptchaVerifier;

      // Send OTP via Firebase
      const confirmationResult = await auth.signInWithPhoneNumber(
        loginPhone,
        appVerifier
      );

      confirmationResultRef.current = confirmationResult;
      setOtpVisible(true);
      setLoginMsg("OTP sent! Please enter the code.");

    } catch (err) {
      console.error("Error sending OTP:", err);
      setLoginMsg("Failed to send OTP. Please try again.");

      // Reset reCAPTCHA on error
      if (window.recaptchaVerifier) {
        window.recaptchaVerifier.clear();
        window.recaptchaVerifier = null;
      }
    }
  }

  async function verifyOtp() {
    if (!otp) return alert("Enter OTP code");

    // TEST MODE: Bypass Firebase OTP for testing
    if (otp === "123123") {
      console.log("✅ Using test OTP bypass");
      setLoginMsg("Verifying...");

      try {
        const phone = loginPhone;
        setPhone(phone);
        setPhoneToStorage(phone);

        const data = await apiFetch(`/check?phone=${encodeURIComponent(phone)}`);

        if (data.exists && data.completed) {
          const me = await apiFetch(`/me?phone=${encodeURIComponent(phone)}`);
          setUser(me);
          setView("dashboard");
        } else {
          await apiFetch("/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone })
          });
          setView("register");
        }
        return;
      } catch (err) {
        console.error("Test login error:", err);
        setLoginMsg("Login failed. Please try again.");
        return;
      }
    }

    // Normal Firebase OTP verification
    if (!confirmationResultRef.current) {
      return alert("Please request OTP first");
    }

    setLoginMsg("Verifying OTP...");

    try {
      // Verify the OTP code
      const result = await confirmationResultRef.current.confirm(otp);
      const user = result.user;

      console.log("✅ OTP verified successfully:", user.phoneNumber);

      // Now check if user exists in backend
      const phone = user.phoneNumber;
      setPhone(phone);
      setPhoneToStorage(phone);

      const data = await apiFetch(`/check?phone=${encodeURIComponent(phone)}`);

      if (data.exists && data.completed) {
        // Existing user -> Dashboard
        const me = await apiFetch(`/me?phone=${encodeURIComponent(phone)}`);
        setUser(me);
        setView("dashboard");
      } else {
        // New/Incomplete user -> Registration
        await apiFetch("/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone })
        });
        setView("register");
      }

    } catch (err) {
      console.error("OTP verification error:", err);
      setLoginMsg("Invalid OTP. Please try again.");
      setOtp("");
    }
  }


  async function submitName() {
    if (!registerName) return alert("Enter your name");
    if (!phone) return alert("Phone not found");
    await apiFetch("/register/name", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phone, name: registerName })
    });
    setRegisterStep(2);
  }

  async function submitRole(role) {
    if (!phone) return alert("Phone not found");
    await apiFetch("/register/role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phone, role })
    });
    const me = await apiFetch(`/me?phone=${encodeURIComponent(phone)}`);
    setUser(me);
    setPhone(phone);
    setView("dashboard");
  }

  async function loadMenu() {
    if (paymentPollingRef.current) {
      clearTimeout(paymentPollingRef.current);
      paymentPollingRef.current = null;
    }
    setMenuView("menu");
    setUploadPreview("");
    setPaymentData(null);
    setActiveChat(null);
    setVetNameInput("");
    setVetPhoneInput("");
    setVetAddressInput("");
    setVetReasonInput("");
    setHighlightRequestId(null);
    setSingleVetRequest(null);
  }

  function showVetRequest() {
    setVetData({});
    setVetNameInput("");
    setVetPhoneInput("");
    setVetAddressInput("");
    setVetReasonInput("");
    setMenuView("vet_name");
  }

  function vetStep2(name) {
    if (!name) return alert("Enter name");
    setVetData({ name });
    setMenuView("vet_phone");
  }

  function vetStep3(vetPhone) {
    if (!vetPhone) return alert("Enter phone");
    setVetData((prev) => ({ ...prev, phone: vetPhone }));
    setMenuView("vet_address");
  }

  function vetStep4(address) {
    if (!address) return alert("Enter address");
    setVetData((prev) => ({ ...prev, address }));
    setMenuView("vet_reason");
  }

  function vetStep5(reason) {
    if (!reason) return alert("Enter problem description");
    setVetData((prev) => ({ ...prev, reason }));
    setMenuView("vet_image");
  }

  async function uploadVetMedia(file, type) {
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    const data = await apiFetch("/upload-media", { method: "POST", body: formData });
    const url = resolveMediaUrl(data.mediaUrl);
    if (type === "image") {
      setVetData((prev) => ({ ...prev, imageUrl: data.mediaUrl }));
      setUploadPreview(url);
    }
    if (type === "audio") {
      setVetData((prev) => ({ ...prev, audioUrl: data.mediaUrl }));
      setUploadPreview(url);
    }
  }

  function confirmVetImage(confirm) {
    if (!confirm) {
      setVetData((prev) => ({ ...prev, imageUrl: null }));
      setUploadPreview("");
      return;
    }
    setUploadPreview("");
    setMenuView("vet_audio");
  }

  function confirmVetAudio(confirm) {
    if (!confirm) {
      setVetData((prev) => ({ ...prev, audioUrl: null }));
      setUploadPreview("");
      return;
    }
    setUploadPreview("");
  }

  async function submitVetRequest() {
    if (isSubmitting) return; // Prevent double click
    setIsSubmitting(true);
    try {
      const data = await apiFetch("/request/veterinarian", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, ...vetData })
      });
      alert(`✅ Veterinarian request submitted! Request ID: ${data.requestId}`);
      setVetData({});
      loadMenu();
    } catch (e) {
      alert("Failed to submit request.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function listRequests(type, page = 0) {
    try {
      console.log(`Fetching ${type} requests, page ${page}`);

      // For veterinarian requests, we need to handle both pending and approved
      if (type === 'pending' || type === 'approved') {
        setCurrentRequestType(type); // Track the current request type

        // Fetch all veterinarian requests
        const allVetRequests = await apiFetch(`/list/veterinarian?page=${page}`);
        console.log('All veterinarian requests:', allVetRequests);

        if (!allVetRequests.records) {
          console.error('No records found:', allVetRequests);
          setListData({ records: [], hasMore: false, total: 0, page });
          setMenuView("list_vet");
          return;
        }

        // Get approved requests
        const approvedRequests = await apiFetch('/approved-requests');
        const approvedRequestIds = approvedRequests.map(r => r.requestId);

        // Add approved status to each request
        const processedRecords = allVetRequests.records.map(req => ({
          ...req,
          approved: approvedRequestIds.includes(req.requestId)
        }));

        // Filter based on type
        const filteredRecords = type === 'pending'
          ? processedRecords.filter(r => !r.approved)
          : processedRecords.filter(r => r.approved);

        const filteredData = {
          records: filteredRecords,
          hasMore: allVetRequests.hasMore,
          total: filteredRecords.length,
          page
        };

        console.log(`Filtered ${type} requests:`, filteredData);
        setListData(filteredData);
      } else {
        setCurrentRequestType(type); // Track the current request type

        // For cattle requests
        const data = await apiFetch(`/list/${type}?page=${page}`);
        console.log(`Received ${type} data:`, data);

        if (!data.records) {
          console.error('Invalid data format from server:', data);
          return;
        }

        setListData(data);
      }

      setCurrentPage(page);
      setMenuView(type === "cattle" ? "list_cattle" : "list_vet");
    } catch (error) {
      console.error('Error fetching requests:', error);
      alert(`Failed to load requests: ${error.message}`);
    }
  }

  async function approveVetRequest(requestId) {
    const data = await apiFetch("/approve-vet", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, requestId })
    });
    if (data.success) {
      alert("✅ Request approved! Payment request sent to farmer.");
      showPaymentVerification(requestId);
    } else {
      alert(data.message || "Error approving request");
    }
  }

  async function showVetRequestByNotification(requestId) {
    try {
      // Load the list and find the specific request
      const data = await apiFetch(`/list/veterinarian?page=0`);
      const foundRequest = data.records.find((r) => r.requestId === requestId);
      if (foundRequest) {
        setSingleVetRequest(foundRequest);
        setMenuView("vet_request_single");
      } else {
        // If not found on page 0, show the list view
        setListData(data);
        setCurrentPage(0);
        setMenuView("list_vet");
        setHighlightRequestId(requestId);
        alert("Request not found on first page. Showing list.");
      }
    } catch (e) {
      alert(e.message || "Failed to load request");
      loadMenu();
    }
  }

  async function showPaymentUpload(requestId) {
    const data = await apiFetch(`/payment-status?requestId=${requestId}`);
    if (!data.success) {
      alert("Request not found");
      return;
    }
    setPaymentData({ ...data, requestId });
    setMenuView("payment_upload");
  }

  async function showPaymentVerification(requestId) {
    if (paymentPollingRef.current) {
      clearTimeout(paymentPollingRef.current);
      paymentPollingRef.current = null;
    }
    const data = await apiFetch(`/payment-status?requestId=${requestId}`);
    if (!data.success) {
      alert("Request not found");
      return;
    }
    setPaymentData({ ...data, requestId });
    setMenuView("payment_verify");
    if (!data.paymentVerified && !data.paymentScreenshot) {
      paymentPollingRef.current = setTimeout(() => {
        showPaymentVerification(requestId);
      }, 5000);
    }
  }

  async function uploadPaymentScreenshot(file, requestId) {
    if (!file) return alert("Please select a screenshot first");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("requestId", requestId);
    formData.append("farmerPhone", phone);
    const data = await apiFetch("/upload-payment", { method: "POST", body: formData });
    if (data.success) {
      alert("✅ Payment screenshot uploaded! Waiting for veterinarian verification.");
      showPaymentUpload(requestId);
    } else {
      alert("❌ Upload failed. Please try again.");
    }
  }

  async function checkPendingVerifications() {
    const data = await apiFetch(`/vet-pending-verifications?phone=${encodeURIComponent(phone)}`);
    if (!data.pending || data.pending.length === 0) {
      alert("No pending payment verifications");
      loadMenu();
      return;
    }
    setPendingVerifications(data.pending);
    setMenuView("pending_verifications");
  }

  async function verifyPayment(requestId, approve) {
    try {
      const data = await apiFetch("/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, requestId, approve })
      });
      if (data.success) {
        if (approve) {
          alert("✅ Payment verified! Chat is now active.");
          await openChat(requestId);
        } else {
          alert("❌ Payment rejected. Farmer will be asked to resend.");
          showPaymentVerification(requestId);
        }
      } else {
        alert("Failed to verify payment. Please try again.");
        loadMenu();
      }
    } catch (error) {
      console.error("Error verifying payment:", error);
      alert("Error verifying payment. Please try again.");
      loadMenu();
    }
  }

  async function openChat(requestId) {
    try {
      console.log("🔵 Opening chat for requestId:", requestId);
      localStorage.setItem("lastChatRequestId", requestId);
      setHighlightRequestId(requestId);

      // Small delay to allow database update to complete
      await new Promise(resolve => setTimeout(resolve, 500));

      let data = await apiFetch(
        `/chat-data?requestId=${requestId}&userPhone=${encodeURIComponent(phone)}`
      );

      console.log("🔵 Chat data received:", data);

      // Retry once if failed (database might still be updating)
      if (data.success === false || !data.requestId) {
        console.log("⚠️ First attempt failed, retrying after 1 second...");
        await new Promise(resolve => setTimeout(resolve, 1000));
        data = await apiFetch(
          `/chat-data?requestId=${requestId}&userPhone=${encodeURIComponent(phone)}`
        );
        console.log("🔵 Retry chat data received:", data);
      }

      // Check if API returned error after retry
      if (data.success === false || !data.requestId) {
        console.error("❌ Chat data fetch failed after retry:", data);
        alert("Failed to load chat data. The chat may not be active yet. Please try again from the menu.");
        localStorage.removeItem("lastChatRequestId");
        loadMenu();
        return;
      }

      // Check if chat is still active
      if (!data.chatActive) {
        alert("This chat has been ended and is no longer available.");
        localStorage.removeItem("lastChatRequestId");
        loadMenu();
        return;
      }

      console.log("✅ Setting active chat and switching to chat view");
      setActiveChat(data);
      setMenuView("chat");
      await loadChatMessages(requestId);
      console.log("✅ Chat opened successfully");
    } catch (error) {
      console.error("❌ Error opening chat:", error);
      alert("Failed to open chat. Please try again from the menu.");
      loadMenu();
    }
  }

  async function loadChatMessages(requestId) {
    console.log(`📥 loading chat messages for request: ${requestId}`);
    const data = await apiFetch(`/chat-messages?requestId=${requestId}`);
    console.log("📥 received chat messages:", data);
    setChatMessages(data.messages || []);
  }

  async function sendChatMessage() {
    const textToSend = chatText.trim();
    if (!textToSend) return;

    // Optimistically clear the input immediately
    setChatText("");

    // NEW: Optimistically add message to list
    const optimisticMessage = {
      senderPhone: phone,
      messageText: textToSend,
      timestamp: new Date().toISOString(),
      mediaUrl: null,
      mediaType: null
    };
    setChatMessages((prev) => [...prev, optimisticMessage]);

    try {
      console.log("📤 Sending chat message:", textToSend);
      await apiFetch("/send-chat-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: activeChat.requestId,
          senderPhone: phone,
          messageText: textToSend
        })
      });
      console.log("✅ Message sent successfully");
      // Fetch latest to ensure consistency (and get real DB timestamps/IDs)
      loadChatMessages(activeChat.requestId);
    } catch (err) {
      console.error("❌ Error sending message:", err);
      // Restore text if send fails and remove optimistic message
      setChatText(textToSend);
      setChatMessages((prev) => prev.filter((m) => m !== optimisticMessage));
      alert("Failed to send message. Please try again.");
    }
  }

  async function sendChatMedia(type, file) {
    if (!file) return;

    // Create a local preview URL
    const localPreviewUrl = URL.createObjectURL(file);

    // NEW: Optimistically add message to list
    const optimisticMessage = {
      senderPhone: phone,
      messageText: file.name,
      timestamp: new Date().toISOString(),
      mediaUrl: localPreviewUrl,
      mediaType: type,
      isOptimistic: true // Flag to identify local vs server messages
    };

    setChatMessages((prev) => [...prev, optimisticMessage]);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadData = await apiFetch("/upload-media", { method: "POST", body: formData });

      await apiFetch("/send-chat-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: activeChat.requestId,
          senderPhone: phone,
          messageText: file.name,
          mediaUrl: uploadData.mediaUrl,
          mediaType: type
        })
      });
      loadChatMessages(activeChat.requestId);
    } catch (err) {
      console.error("❌ Error sending media:", err);
      // Remove optimistic message on failure
      setChatMessages((prev) => prev.filter((m) => m !== optimisticMessage));
      alert("Failed to send media. Please try again.");
    }
  }

  async function startVoiceRecording() {
    try {
      // Check if browser supports getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        // Check if it's an HTTPS issue
        if (window.location.protocol !== 'https:' && window.location.hostname !== 'localhost') {
          alert('🔒 Voice recording requires HTTPS\n\nPlease access the app using:\nhttps://your-domain.com\n\nOr use localhost for testing.');
          return;
        }
        alert('❌ Your browser does not support voice recording.\n\nPlease use Chrome, Firefox, or Safari.');
        return;
      }

      // This will automatically trigger the browser's permission prompt if not granted
      console.log('🎤 Requesting microphone access...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      console.log('✅ Microphone access granted');

      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        setIsRecording(false); // Update UI immediately
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const audioFile = new File([audioBlob], 'voice-message.webm', { type: 'audio/webm' });

        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());

        // Send the audio
        await sendChatMedia('audio', audioFile);
      };

      mediaRecorder.start();
      setIsRecording(true);
      console.log('🔴 Recording started');
    } catch (err) {
      console.error('❌ Microphone error:', err);
      setIsRecording(false);

      // Only show error if user explicitly denied permission
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        alert('🎤 Microphone permission denied.\n\nTo use voice messages, please allow microphone access and try again.');
      } else if (err.name === 'NotFoundError') {
        alert('❌ No microphone found on this device.');
      } else {
        alert('❌ Could not access microphone.\n\nError: ' + err.message);
      }
    }
  }

  function stopVoiceRecording() {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
  }

  async function endChat() {
    if (!confirm("Are you sure you want to end this chat?")) return;
    await apiFetch("/end-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId: activeChat.requestId })
    });

    // Show chat summary instead of going directly to menu
    setMenuView("chat_summary");
    localStorage.removeItem("lastChatRequestId");
  }

  // Favorite Vets Functions
  async function addToFavorites(vetPhone) {
    try {
      await apiFetch("/add-favorite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ farmerPhone: phone, vetPhone })
      });
      alert("Added to favorites! ⭐");
    } catch (err) {
      alert("Failed to add to favorites");
    }
  }

  function requestFromFavorite(vet) {
    // Pre-fill vet request form with favorite vet info
    setVetNameInput(vet.name);
    setVetPhoneInput(vet.phone);
    setMenuView("vet_address"); // Skip to address step
  }

  function logout() {
    if (!confirm("Are you sure you want to logout?")) return;
    localStorage.removeItem("lastChatRequestId");
    setUser(null);
    setPhone("");
    setView("login");
  }


  if (view === "loading") {
    return <div className="loading">Loading...</div>;
  }

  if (view === "login") {
    return (
      <>
        <LanguageSwitcher />
        <Login
          loginPhone={loginPhone}
          setLoginPhone={setLoginPhone}
          otp={otp}
          setOtp={setOtp}
          otpVisible={otpVisible}
          loginMsg={loginMsg}
          checkUser={checkUser}
          verifyOtp={verifyOtp}
          clearAllStorage={clearAllStorage}
        />
      </>
    );
  }

  if (view === "register") {
    return (
      <>
        <LanguageSwitcher />
        <Register
          registerStep={registerStep}
          registerName={registerName}
          setRegisterName={setRegisterName}
          submitName={submitName}
          submitRole={submitRole}
          goBackToLogin={logout}
        />
      </>
    );
  }

  return (
    <>
      <LanguageSwitcher />
      <Dashboard
        user={user}
        userRole={userRole}
        isSubmitting={isSubmitting} // Pass to Dashboard
        notifications={notifications}
        pendingPayment={pendingPayment}
        highlightRequestId={highlightRequestId}
        setHighlightRequestId={setHighlightRequestId}
        singleVetRequest={singleVetRequest}
        showVetRequestByNotification={showVetRequestByNotification}
        menuView={menuView}
        setMenuView={setMenuView}
        loadMenu={loadMenu}
        showVetRequest={showVetRequest}
        listRequests={listRequests}
        vetNameInput={vetNameInput}
        setVetNameInput={setVetNameInput}
        vetPhoneInput={vetPhoneInput}
        setVetPhoneInput={setVetPhoneInput}
        vetAddressInput={vetAddressInput}
        setVetAddressInput={setVetAddressInput}
        vetReasonInput={vetReasonInput}
        setVetReasonInput={setVetReasonInput}
        vetStep2={vetStep2}
        vetStep3={vetStep3}
        vetStep4={vetStep4}
        vetStep5={vetStep5}
        uploadVetMedia={uploadVetMedia}
        uploadPreview={uploadPreview}
        confirmVetImage={confirmVetImage}
        confirmVetAudio={confirmVetAudio}
        submitVetRequest={submitVetRequest}
        listData={listData}
        currentPage={currentPage}
        approveVetRequest={approveVetRequest}
        paymentData={paymentData}
        showPaymentUpload={showPaymentUpload}
        showPaymentVerification={showPaymentVerification}
        openChat={openChat}
        verifyPayment={verifyPayment}
        setUploadPreview={setUploadPreview}
        uploadPaymentScreenshot={uploadPaymentScreenshot}
        pendingVerifications={pendingVerifications}
        checkPendingVerifications={checkPendingVerifications}
        activeChat={activeChat}
        chatMessages={chatMessages}
        chatText={chatText}
        setChatText={setChatText}
        sendChatMessage={sendChatMessage}
        sendChatMedia={sendChatMedia}
        startVoiceRecording={startVoiceRecording}
        stopVoiceRecording={stopVoiceRecording}
        isRecording={isRecording}
        endChat={endChat}
        resolveMediaUrl={resolveMediaUrl}
        logout={logout}
        PAYMENT_AMOUNT={PAYMENT_AMOUNT}
        UPI_ID={UPI_ID}
        phone={phone}
        currentRequestType={currentRequestType}
        Analytics={Analytics}
        FavoriteVets={FavoriteVets}
        addToFavorites={addToFavorites}
        requestFromFavorite={requestFromFavorite}
      />
    </>
  );
}
