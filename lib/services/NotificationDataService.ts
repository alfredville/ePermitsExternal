import { apiFetch } from "@/lib/apiClient";
import type { Application, Payment } from "@/lib/types";

export class NotificationDataService {
  async fetchApplication(applicationId: string): Promise<Application | null> {
    const res = await apiFetch(`/application/${applicationId}`);
    if (!res.ok) return null;
    return res.json();
  }

  async fetchPayment(applicationId: string): Promise<Payment | null> {
    const res = await apiFetch(`/payment/${applicationId}`);
    if (!res.ok) return null;
    let data = await res.json();
    if (Array.isArray(data)) data = data[0] ?? null;
    return data;
  }
}
