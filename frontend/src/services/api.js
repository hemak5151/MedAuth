import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  timeout: 20000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("doctorToken");
    if (token) config.headers["Authorization"] = `Bearer ${token}`;
    return config;
  },
  (err) => Promise.reject(err),
);

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.message || "";

    // Clear the doctor's session only when the doctor token
    // itself is missing or invalid.
    if (
      err.response?.status === 401 &&
      (message === "No token provided." ||
        message === "Token invalid or expired.")
    ) {
      localStorage.removeItem("doctorToken");
      localStorage.removeItem("doctorInfo");
      window.location.href = "/";
    }

    return Promise.reject(err);
  },
);

export const getOTP = async (licenseNumber) =>
  (await api.post("/auth/get-otp", { licenseNumber })).data;
export const doctorLogin = async (licenseNumber, pin, otp) =>
  (await api.post("/auth/doctor-login", { licenseNumber, pin, otp })).data;
export const doctorLogout = async () => {
  try {
    await api.post("/auth/doctor-logout");
  } catch {}
};
export const authenticatePatient = async (method, value) =>
  (await api.post("/auth/patient", { method, value })).data;
export const getPatientRecord = async (id, token) =>
  (await api.get(`/patients/${id}`, { headers: { "x-patient-token": token } }))
    .data;
export const updatePatientRecord = async (id, token, updates) =>
  (
    await api.put(
      `/patients/${id}`,
      { updates },
      { headers: { "x-patient-token": token } },
    )
  ).data;
export const getPatientList = async () => (await api.get("/patients")).data;
export const getAccessLogs = async () => (await api.get("/logs")).data;
export const getBlockchain = async () =>
  (await api.get("/logs/blockchain")).data;
export const healthCheck = async () => (await api.get("/health")).data;

export default api;
