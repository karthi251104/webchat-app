export default function Login({
  loginPhone,
  setLoginPhone,
  otp,
  setOtp,
  otpVisible,
  loginMsg,
  checkUser,
  verifyOtp,
  clearAllStorage
}) {
  return (
    <div className="login-box">
      <h2>🔐 Login</h2>
      <input
        value={loginPhone}
        onChange={(e) => setLoginPhone(e.target.value)}
        placeholder="+91XXXXXXXXXX"
      />
      <button onClick={checkUser}>Continue</button>
      <button 
        onClick={() => {
          clearAllStorage();
          window.location.reload();
        }}
        style={{background:'#ff6b6b', marginTop:'10px', width:'100%'}}
      >
        🔄 Force Logout (Clear All)
      </button>
      {otpVisible && (
        <div>
          <input
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="Enter OTP"
          />
          <button onClick={verifyOtp}>Verify OTP</button>
        </div>
      )}
      <div id="recaptcha-container"></div>
      <p className="msg">{loginMsg}</p>
    </div>
  );
}
