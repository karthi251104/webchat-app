import { FaBell, FaBellSlash, FaArrowLeft } from "react-icons/fa";
import { useEffect, useRef } from "react";

export default function Dashboard({
  user,
  userRole,
  notifications,
  pendingPayment,
  highlightRequestId,
  setHighlightRequestId,
  singleVetRequest,
  showVetRequestByNotification,
  menuView,
  setMenuView,
  loadMenu,
  showVetRequest,
  listRequests,
  vetNameInput,
  setVetNameInput,
  vetPhoneInput,
  setVetPhoneInput,
  vetAddressInput,
  setVetAddressInput,
  vetReasonInput,
  setVetReasonInput,
  vetStep2,
  vetStep3,
  vetStep4,
  vetStep5,
  uploadVetMedia,
  uploadPreview,
  confirmVetImage,
  confirmVetAudio,
  submitVetRequest,
  listData,
  currentPage,
  approveVetRequest,
  paymentData,
  showPaymentUpload,
  showPaymentVerification,
  openChat,
  verifyPayment,
  setUploadPreview,
  uploadPaymentScreenshot,
  pendingVerifications,
  checkPendingVerifications,
  activeChat,
  chatMessages,
  chatText,
  setChatText,
  sendChatMessage,
  sendChatMedia,
  startVoiceRecording,
  stopVoiceRecording,
  isRecording,
  endChat,
  resolveMediaUrl,
  logout,
  PAYMENT_AMOUNT,
  UPI_ID,
  phone,
  currentRequestType,
  Analytics,
  FavoriteVets,
  addToFavorites,
  requestFromFavorite,
  isSubmitting
}) {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  return (
    <div className="app">
      <div className="container">
        <div className="header">
          <h2>Dashboard</h2>
          <div>
            <span>{user?.name}</span> | <span>{user?.role}</span>
            <button className="back-btn" onClick={logout}>Logout</button>
          </div>
        </div>
        <div className="content">
          <div className="notifications">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className="notification"
                onClick={() => {
                  const reqId = notif.data?.requestId || notif.requestId;
                  if (notif.type === "veterinarian") {
                    showVetRequestByNotification?.(reqId);
                  } else if (notif.type === "payment_screenshot") {
                    setHighlightRequestId?.(reqId);
                    showPaymentVerification(reqId);
                  } else if (notif.type === "payment" || notif.type === "payment_request") {
                    setHighlightRequestId?.(reqId);
                    showPaymentUpload(reqId);
                  } else if (notif.type === "chat_active") {
                    setHighlightRequestId?.(reqId);
                    openChat(reqId);
                  }
                }}
              >
                <strong>🔔 New Notification</strong>
                <br />
                {notif.message}
                <br />
                <small>Click to view details</small>
              </div>
            ))}
          </div>

          {menuView === "menu" && (
            <div className="menu">
              {userRole === "Farmer" && (
                <>
                  {pendingPayment?.hasPending && (
                    <div
                      className="notification"
                      onClick={() => showPaymentUpload(pendingPayment.requestId)}
                    >
                      <strong>⚠️ Pending Payment</strong>
                      <br />
                      You have a pending payment for veterinarian request.
                      <br />
                      <small>Click to complete payment</small>
                    </div>
                  )}


                  <button className="menu-btn" onClick={showVetRequest}>🩺 Veterinarian Request</button>
                  <button className="menu-btn" onClick={() => setMenuView("favorites")}>⭐ My Favorite Vets</button>
                </>
              )}
              {userRole === "Veterinarian" && (
                <>
                  <button className="menu-btn" onClick={() => listRequests("pending")}>
                    📋 Pending Requests
                  </button>
                  <button className="menu-btn" onClick={() => listRequests("approved")}>
                    ✅ Approved Requests
                  </button>
                  <button className="menu-btn" onClick={() => setMenuView("analytics")}>
                    📊 Analytics
                  </button>
                </>
              )}
            </div>
          )}


          {menuView === "vet_name" && (
            <div>
              <button className="back-btn" onClick={loadMenu}>←</button>
              <h3>Step 1: Enter Your Name</h3>
              <input
                type="text"
                placeholder="Full Name"
                value={vetNameInput}
                onChange={(e) => setVetNameInput(e.target.value)}
              />
              <button onClick={() => vetStep2(vetNameInput)}>Next</button>
            </div>
          )}

          {menuView === "vet_phone" && (
            <div>
              <button className="back-btn" onClick={() => setMenuView("vet_name")}>←</button>
              <h3>Step 2: Enter Phone Number</h3>
              <input
                type="text"
                placeholder="Phone Number"
                value={vetPhoneInput}
                onChange={(e) => setVetPhoneInput(e.target.value)}
              />
              <button onClick={() => vetStep3(vetPhoneInput)}>Next</button>
            </div>
          )}

          {menuView === "vet_address" && (
            <div>
              <button className="back-btn" onClick={() => setMenuView("vet_phone")}>←</button>
              <h3>Step 3: Enter Address</h3>
              <textarea
                rows={4}
                placeholder="Your address"
                value={vetAddressInput}
                onChange={(e) => setVetAddressInput(e.target.value)}
              />
              <button onClick={() => vetStep4(vetAddressInput)}>Next</button>
            </div>
          )}

          {menuView === "vet_reason" && (
            <div>
              <button className="back-btn" onClick={() => setMenuView("vet_address")}>←</button>
              <h3>Step 4: Describe the Problem</h3>
              <textarea
                rows={4}
                placeholder="Describe the problem"
                value={vetReasonInput}
                onChange={(e) => setVetReasonInput(e.target.value)}
              />
              <button onClick={() => vetStep5(vetReasonInput)}>Next</button>
            </div>
          )}

          {menuView === "vet_image" && (
            <div>
              <button className="back-btn" onClick={() => setMenuView("vet_reason")}>←</button>
              <h3>Step 5: Upload Image (Optional)</h3>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => uploadVetMedia(e.target.files?.[0], "image")}
              />
              {uploadPreview && (
                <div>
                  <img src={uploadPreview} className="media-preview" alt="preview" />
                  <div>
                    <button className="menu-btn" onClick={() => confirmVetImage(true)}>✅ Confirm Image</button>
                    <button className="menu-btn" onClick={() => confirmVetImage(false)}>🔄 Resend Image</button>
                  </div>
                </div>
              )}
              {!uploadPreview && <button onClick={() => setMenuView("vet_audio")}>Skip</button>}
            </div>
          )}

          {menuView === "vet_audio" && (
            <div>
              <button className="back-btn" onClick={() => setMenuView("vet_image")}>←</button>
              <h3>Step 6: Upload Audio (Optional)</h3>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => uploadVetMedia(e.target.files?.[0], "audio")}
              />
              {uploadPreview && (
                <div>
                  <audio controls src={uploadPreview} style={{ width: "100%" }} />
                  <div>
                    <button className="menu-btn" onClick={() => confirmVetAudio(true)}>✅ Confirm Audio</button>
                    <button className="menu-btn" onClick={() => confirmVetAudio(false)}>🔄 Resend Audio</button>
                  </div>
                </div>
              )}
              <button onClick={submitVetRequest} disabled={isSubmitting}>
                {isSubmitting ? "Submitting..." : "Submit Request"}
              </button>
            </div>
          )}

          {menuView === "vet_request_single" && (
            <div>
              <button className="back-btn" onClick={loadMenu}>←</button>
              {!singleVetRequest ? (
                <p>Request not found.</p>
              ) : (
                <div className="request-card">
                  <h3>Veterinarian Request</h3>
                  <strong>Farmer:</strong> {singleVetRequest.name}<br />
                  <strong>Phone:</strong> {singleVetRequest.phone}<br />
                  <strong>Address:</strong> {singleVetRequest.address}<br />
                  <strong>Problem:</strong> {singleVetRequest.reason}<br />
                  <strong>ID:</strong> {singleVetRequest.requestId}<br />
                  {singleVetRequest.imageUrl && (
                    <img src={resolveMediaUrl(singleVetRequest.imageUrl)} className="media-preview" alt="vet" />
                  )}
                  {singleVetRequest.audioUrl && (
                    <audio controls src={resolveMediaUrl(singleVetRequest.audioUrl)} style={{ maxWidth: 250 }} />
                  )}
                  {userRole === "Veterinarian" && (
                    singleVetRequest.approved ? (
                      <button className="approve-btn" disabled>✅ Approved</button>
                    ) : (
                      <button className="approve-btn" onClick={() => approveVetRequest(singleVetRequest.requestId)}>
                        ✅ Approve
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}

          {menuView === "list_vet" && (
            <div>
              <button className="back-btn" onClick={loadMenu}>←</button>
              <h3>
                Veterinarian Requests (Page {currentPage + 1})
              </h3>
              {listData.records && listData.records.length > 0 ? (
                listData.records.map((req, idx) => (
                  <div
                    key={req.requestId}
                    className={`request-card ${highlightRequestId === req.requestId ? "highlight" : ""}`}
                  >
                    <strong>#{idx + 1}</strong><br />
                    Farmer: {req.name}<br />
                    Phone: {req.phone}<br />
                    Address: {req.address}<br />
                    Problem: {req.reason}<br />
                    ID: {req.requestId}<br />
                    {req.imageUrl && (
                      <img src={resolveMediaUrl(req.imageUrl)} className="media-preview" alt="vet" />
                    )}
                    {req.audioUrl && (
                      <audio controls src={resolveMediaUrl(req.audioUrl)} style={{ maxWidth: 250 }} />
                    )}
                    {userRole === "Veterinarian" && !req.approved && (
                      <button className="approve-btn" onClick={() => approveVetRequest(req.requestId)}>
                        ✅ Approve
                      </button>
                    )}
                    {req.approved && (
                      <button className="approve-btn" disabled>✅ Approved</button>
                    )}
                  </div>
                ))
              ) : (
                <p>No requests found.</p>
              )}
              <div className="pager">
                {currentPage > 0 && (
                  <button onClick={() => listRequests(currentRequestType, currentPage - 1)}>
                    ← Previous
                  </button>
                )}
                {listData.hasMore && (
                  <button onClick={() => listRequests(currentRequestType, currentPage + 1)}>
                    Next →
                  </button>
                )}
              </div>
            </div>
          )}

          {menuView === "payment_upload" && paymentData && (
            <div>
              <h3>💳 Payment Required</h3>
              <div className="payment-section">
                <p><strong>Request ID:</strong> {paymentData.requestId}</p>
                <p><strong>Veterinarian:</strong> {paymentData.vetName || "Assigned"}</p>
                <p><strong>Amount to Pay:</strong> ₹{PAYMENT_AMOUNT}</p>
                <p><strong>UPI ID:</strong> {UPI_ID}</p>
                <div className="payment-instructions">
                  <strong>⚠️ Payment Instructions:</strong>
                  <br />
                  1. Pay ₹{PAYMENT_AMOUNT} to UPI ID: <strong>{UPI_ID}</strong>
                  <br />
                  2. Take a screenshot of payment confirmation
                  <br />
                  3. Upload the screenshot below
                  <br />
                  4. Wait for veterinarian to verify payment
                </div>
                {paymentData.awaitingScreenshot ? (
                  <>
                    <div className="payment-success">
                      ✅ Screenshot uploaded! Waiting for verification...
                    </div>
                    <img
                      src={resolveMediaUrl(paymentData.paymentScreenshot)}
                      className="media-preview"
                      alt="payment"
                    />
                  </>
                ) : (
                  <>
                    <h4>Upload Payment Screenshot:</h4>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => setUploadPreview(event.target.result);
                          reader.readAsDataURL(file);
                          uploadPaymentScreenshot(file, paymentData.requestId);
                        }
                      }}
                    />
                    {uploadPreview && <img src={uploadPreview} className="media-preview" alt="preview" />}
                  </>
                )}
                <p className="payment-attempt">
                  <small>Attempt {paymentData.paymentAttempt || 1} of 3</small>
                </p>
              </div>
              <button className="back-btn" onClick={loadMenu}>←</button>
            </div>
          )}

          {menuView === "pending_verifications" && (
            <div>
              <button className="back-btn" onClick={loadMenu}>←</button>
              <h3>💳 Pending Payment Verifications</h3>
              {pendingVerifications.map((req, i) => (
                <div key={req.requestId} className="request-card">
                  <strong>#{i + 1}</strong><br />
                  Farmer: {req.farmerName}<br />
                  Request ID: {req.requestId}<br />
                  Status: {req.awaitingScreenshot ? "Screenshot uploaded ✅" : "Waiting for screenshot ⏳"}<br />
                  <button className="approve-btn" onClick={() => showPaymentVerification(req.requestId)}>
                    View Details
                  </button>
                </div>
              ))}
            </div>
          )}

          {menuView === "payment_verify" && paymentData && (
            <div>
              <h3>💳 Payment Verification - {paymentData.requestId}</h3>
              <div className="payment-section">
                <p><strong>Farmer:</strong> {paymentData.farmerName}</p>
                <p><strong>Payment Amount:</strong> ₹{PAYMENT_AMOUNT}</p>
                <p>
                  <strong>Status:</strong>{" "}
                  {paymentData.paymentVerified
                    ? "Verified ✅"
                    : paymentData.awaitingScreenshot
                      ? "Waiting for verification..."
                      : "Waiting for screenshot..."}
                </p>
                {paymentData.paymentScreenshot ? (
                  <>
                    <h4>Payment Screenshot:</h4>
                    <img
                      src={resolveMediaUrl(paymentData.paymentScreenshot)}
                      className="media-preview"
                      alt="payment"
                    />
                    {!paymentData.paymentVerified ? (
                      <>
                        <button className="approve-btn" onClick={() => verifyPayment(paymentData.requestId, true)}>
                          ✅ Verify Payment
                        </button>
                        <button
                          onClick={() => verifyPayment(paymentData.requestId, false)}
                          className="reject-btn"
                        >
                          ❌ Reject Payment
                        </button>
                      </>
                    ) : (
                      <p className="verified-text">✅ Payment verified. Chat is active.</p>
                    )}
                  </>
                ) : (
                  <p>⏳ Waiting for farmer to upload payment screenshot...</p>
                )}
              </div>
              <button className="back-btn" onClick={loadMenu}>←</button>
            </div>
          )}

          {menuView === "analytics" && Analytics && (
            <Analytics phone={phone} onBack={loadMenu} />
          )}

          {menuView === "favorites" && FavoriteVets && (
            <FavoriteVets
              phone={phone}
              onBack={loadMenu}
              onRequestVet={requestFromFavorite}
            />
          )}

          {menuView === "chat_summary" && activeChat && (
            <div className="chat-summary-box">
              <h2>💬 Chat Ended</h2>
              <div className="summary-content">
                <p style={{ textAlign: 'center', color: '#666', marginBottom: '30px' }}>
                  The chat has been ended. Thank you for using our service!
                </p>

                <div className="summary-details">
                  <h3>Chat Details</h3>
                  <p><strong>Request ID:</strong> {activeChat.requestId}</p>
                  <p><strong>Farmer:</strong> {activeChat.farmerName}</p>
                  <p><strong>Veterinarian:</strong> {activeChat.approverName}</p>
                  <p><strong>Problem:</strong> {activeChat.problem}</p>
                </div>

                {userRole === "Farmer" && (
                  <div style={{ marginTop: '30px', textAlign: 'center' }}>
                    <button
                      className="favorite-btn"
                      onClick={() => {
                        addToFavorites(activeChat.approverPhone);
                      }}
                      style={{ fontSize: '16px', padding: '15px 30px' }}
                    >
                      ⭐ Add {activeChat.approverName} to Favorites
                    </button>
                    <p style={{ color: '#666', fontSize: '14px', marginTop: '10px' }}>
                      Save this vet for quick access in the future!
                    </p>
                  </div>
                )}
              </div>

              <button onClick={loadMenu} style={{ marginTop: '30px', width: '100%' }}>
                ←
              </button>
            </div>
          )}

          {menuView === "chat" && activeChat && (
            <div className="chat-container">
              <div className="chat-area">
                <div className="chat-header">
                  <h3>💬 Chat with {activeChat.otherPersonName}</h3>
                  <button className="back-btn" onClick={endChat}>End Chat</button>
                </div>
                <div className="messages">
                  {chatMessages.map((msg, idx) => {
                    const isMe = msg.senderPhone === phone;
                    const timestamp = msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';

                    return (
                      <div key={idx} className={`msg ${isMe ? "me" : "them"}`}>
                        {msg.mediaUrl && msg.mediaType === "image" && (
                          <img src={resolveMediaUrl(msg.mediaUrl)} className="media-preview" alt="chat" />
                        )}
                        {msg.mediaUrl && msg.mediaType === "audio" && (
                          <div className="audio-message">
                            <audio controls src={resolveMediaUrl(msg.mediaUrl)} />
                          </div>
                        )}
                        {msg.mediaUrl && msg.mediaType === "video" && (
                          <video controls src={resolveMediaUrl(msg.mediaUrl)} className="media-preview" />
                        )}
                        {msg.messageText && (
                          <div className="message-text">{msg.messageText}</div>
                        )}
                        <div className="message-timestamp">{timestamp}</div>
                      </div>
                    );
                  })}
                  {chatMessages.length === 0 && (
                    <div style={{ textAlign: "center", padding: "20px", color: "#666" }}>
                      <p>No messages yet. Start the conversation!</p>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
                <div className="input-area">
                  {!chatText && (
                    <>
                      <button
                        className="media-btn"
                        onClick={() => document.getElementById('chat-image-input').click()}
                        title="Send Image"
                      >
                        📷
                      </button>
                      <input
                        id="chat-image-input"
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => sendChatMedia("image", e.target.files?.[0])}
                      />

                      <button
                        className="media-btn"
                        onClick={() => document.getElementById('chat-video-input').click()}
                        title="Upload Video"
                      >
                        📹
                      </button>
                      <input
                        id="chat-video-input"
                        type="file"
                        accept="video/*"
                        style={{ display: 'none' }}
                        onChange={(e) => sendChatMedia("video", e.target.files?.[0])}
                      />

                      <button
                        className="media-btn"
                        onClick={() => {
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = 'video/*';
                          input.capture = 'environment';
                          input.onchange = (e) => sendChatMedia("video", e.target.files?.[0]);
                          input.click();
                        }}
                        title="Record Video"
                      >
                        🎥
                      </button>
                    </>
                  )}

                  <input
                    type="text"
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendChatMessage()}
                    placeholder="Type a message"
                    style={{ flex: 1 }}
                  />

                  {chatText ? (
                    <button className="send-btn" onClick={sendChatMessage}>
                      ➤
                    </button>
                  ) : (
                    <button
                      className="voice-btn"
                      onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
                      title={isRecording ? "Click to stop and send" : "Click to record voice"}
                    >
                      {isRecording ? '🔴' : '🎤'}
                    </button>
                  )}
                </div>
              </div>
              <div className="sidebar">
                <h3>Chat Info</h3>
                <div>
                  <strong>Request ID:</strong> {activeChat.requestId}<br />
                  <strong>Farmer:</strong> {activeChat.farmerName}<br />
                  <strong>Veterinarian:</strong> {activeChat.approverName}<br />
                  <strong>Problem:</strong> {activeChat.problem}
                </div>
                {userRole === "Farmer" && (
                  <button
                    className="favorite-btn"
                    onClick={() => addToFavorites(activeChat.approverPhone)}
                    style={{ marginTop: '20px', width: '100%' }}
                  >
                    ⭐ Add Vet to Favorites
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
