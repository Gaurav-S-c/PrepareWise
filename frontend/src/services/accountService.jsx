
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000/api";

export const accountService = {
  async deleteAccount(password, token) {
    const response = await fetch(`${API_BASE_URL}/account`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ password }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error?.message ||
        data?.message ||
        "Could not delete your account."
      );
    }

    return data;
  },
};
