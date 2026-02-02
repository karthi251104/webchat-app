export default function Register({
  registerStep,
  registerName,
  setRegisterName,
  submitName,
  submitRole,
  goBackToLogin
}) {
  return (
    <div className="container">
      <h2>Registration</h2>
      {registerStep === 1 && (
        <div>
          <h3>Step 1: Enter Your Name</h3>
          <input
            type="text"
            value={registerName}
            onChange={(e) => setRegisterName(e.target.value)}
            placeholder="Full Name"
          />
          <button onClick={submitName}>Next</button>
          <div style={{ marginTop: "15px" }}>
            <button
              onClick={goBackToLogin}
              style={{ padding: "8px", fontSize: "12px", backgroundColor: "#666" }}
            >
              ⬅ Go back to Login
            </button>
          </div>
        </div>
      )}
      {registerStep === 2 && (
        <div>
          <h3>Step 2: Select Your Role</h3>
          <button className="role-btn" onClick={() => submitRole("Farmer")}>🌾 Farmer</button>
          <button className="role-btn" onClick={() => submitRole("Veterinarian")}>👨‍⚕️ Veterinarian</button>
        </div>
      )}
    </div>
  );
}
