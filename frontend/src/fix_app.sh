#!/bin/bash
# Fix the corrupted App.jsx by adding missing function declaration
sed -i '98a\
\
function getPhoneFromIndexedDb() {\
  return new Promise((resolve) => {\
    const openReq = indexedDB.open("firebaseLocalStorageDb");\
    openReq.onerror = () => resolve(null);\
    openReq.onsuccess = () => {\
      const db = openReq.result;' App.jsx
