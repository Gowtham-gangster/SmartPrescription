import { doctors } from '@/data/doctors';
import { isSupabaseConfigured, requireAuthenticatedUserId, supabase } from '@/lib/supabase';
import { loadDemoDb, requireDemoUserId, saveDemoDb } from '@/lib/demo-mode';
import type { Appointment, AppointmentBooking, Doctor } from '@/types/appointment';
import { mapAppointmentRow, type AppointmentRow } from './api/mappers';

class AppointmentService {
  /**
   * Get all sample doctors (static catalog — labeled as sample data in the UI)
   */
  getDoctors(): Doctor[] {
    return doctors;
  }

  /**
   * Get doctor by ID
   */
  getDoctor(id: string): Doctor | undefined {
    return doctors.find((d) => d.id === id);
  }

  /**
   * Search doctors by specialty or name
   */
  searchDoctors(query: string): Doctor[] {
    const lowerQuery = query.toLowerCase();
    return doctors.filter(
      (d) =>
        d.name.toLowerCase().includes(lowerQuery) ||
        d.specialty.toLowerCase().includes(lowerQuery)
    );
  }

  /**
   * Get all appointments for the authenticated user from Supabase
   */
  async getAppointments(): Promise<Appointment[]> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      return loadDemoDb().appointments.filter((a) => a.patientId === userId);
    }
    const userId = await requireAuthenticatedUserId();
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('patient_id', userId)
      .order('scheduled_date', { ascending: true });

    if (error) {
      throw new Error(error.message);
    }

    return (data as AppointmentRow[]).map(mapAppointmentRow);
  }

  /**
   * Get upcoming appointments
   */
  async getUpcomingAppointments(): Promise<Appointment[]> {
    const appointments = await this.getAppointments();
    const now = new Date();
    return appointments
      .filter((a) => {
        const appointmentDate = new Date(`${a.scheduledDate}T${a.scheduledTime}`);
        return (
          appointmentDate > now &&
          a.status !== 'cancelled' &&
          a.status !== 'completed'
        );
      })
      .sort((a, b) => {
        const dateA = new Date(`${a.scheduledDate}T${a.scheduledTime}`);
        const dateB = new Date(`${b.scheduledDate}T${b.scheduledTime}`);
        return dateA.getTime() - dateB.getTime();
      });
  }

  /**
   * Book an appointment in Supabase (uses a Jitsi demo room link; no real payment or clinic booking)
   */
  async bookAppointment(booking: AppointmentBooking): Promise<Appointment> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const doctor = this.getDoctor(booking.doctorId);
      if (!doctor) throw new Error('Doctor not found');
      const meetingId = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
      const appointment: Appointment = {
        id: crypto.randomUUID(),
        patientId: userId,
        doctorId: booking.doctorId,
        doctor,
        scheduledDate: booking.date,
        scheduledTime: booking.time,
        duration: 30,
        reason: booking.reason,
        status: 'scheduled',
        meetingUrl: `https://meet.jit.si/smartprescription-${meetingId}`,
        createdAt: new Date().toISOString(),
      };
      const db = loadDemoDb();
      db.appointments = [appointment, ...db.appointments];
      saveDemoDb(db);
      return appointment;
    }
    const userId = await requireAuthenticatedUserId();
    const doctor = this.getDoctor(booking.doctorId);
    if (!doctor) {
      throw new Error('Doctor not found');
    }

    const meetingId = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    const meetingUrl = `https://meet.jit.si/smartprescription-${meetingId}`;

    const { data, error } = await supabase
      .from('appointments')
      .insert({
        patient_id: userId,
        doctor_id: booking.doctorId,
        doctor,
        scheduled_date: booking.date,
        scheduled_time: booking.time,
        duration: 30,
        reason: booking.reason,
        symptoms: booking.symptoms ?? null,
        status: 'scheduled',
        meeting_url: meetingUrl,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to book appointment');
    }

    return mapAppointmentRow(data as AppointmentRow);
  }

  /**
   * Cancel an appointment
   */
  async cancelAppointment(appointmentId: string): Promise<Appointment> {
    return this.updateAppointmentStatus(appointmentId, 'cancelled');
  }

  /**
   * Update appointment status
   */
  async updateAppointmentStatus(
    appointmentId: string,
    status: Appointment['status']
  ): Promise<Appointment> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const db = loadDemoDb();
      const idx = db.appointments.findIndex((a) => a.id === appointmentId && a.patientId === userId);
      if (idx === -1) throw new Error('Appointment not found');
      const updated: Appointment = { ...db.appointments[idx], status };
      db.appointments[idx] = updated;
      saveDemoDb(db);
      return updated;
    }
    const { data, error } = await supabase
      .from('appointments')
      .update({ status })
      .eq('id', appointmentId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to update appointment');
    }

    return mapAppointmentRow(data as AppointmentRow);
  }

  /**
   * Get appointment by ID
   */
  async getAppointment(appointmentId: string): Promise<Appointment | undefined> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      return loadDemoDb().appointments.find((a) => a.id === appointmentId && a.patientId === userId);
    }
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? mapAppointmentRow(data as AppointmentRow) : undefined;
  }

  /**
   * Create instant consultation demo room in Supabase
   */
  async createInstantConsultation(
    doctorId: string,
    reason: string
  ): Promise<Appointment> {
    if (!isSupabaseConfigured) {
      const userId = requireDemoUserId();
      const doctor = this.getDoctor(doctorId);
      if (!doctor) throw new Error('Doctor not found');
      const meetingId = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
      const now = new Date();
      const appointment: Appointment = {
        id: crypto.randomUUID(),
        patientId: userId,
        doctorId,
        doctor,
        scheduledDate: now.toISOString().split('T')[0],
        scheduledTime: now.toTimeString().substring(0, 5),
        duration: 30,
        reason,
        status: 'in-progress',
        meetingUrl: `https://meet.jit.si/smartprescription-instant-${meetingId}`,
        isInstant: true,
        linkSentToDoctor: false,
        createdAt: now.toISOString(),
      };
      const db = loadDemoDb();
      db.appointments = [appointment, ...db.appointments];
      saveDemoDb(db);
      return appointment;
    }
    const userId = await requireAuthenticatedUserId();
    const doctor = this.getDoctor(doctorId);
    if (!doctor) {
      throw new Error('Doctor not found');
    }

    const meetingId = crypto.randomUUID().replace(/-/g, '').slice(0, 12);
    const meetingUrl = `https://meet.jit.si/smartprescription-instant-${meetingId}`;
    const now = new Date();

    const { data, error } = await supabase
      .from('appointments')
      .insert({
        patient_id: userId,
        doctor_id: doctorId,
        doctor,
        scheduled_date: now.toISOString().split('T')[0],
        scheduled_time: now.toTimeString().substring(0, 5),
        duration: 30,
        reason,
        status: 'in-progress',
        meeting_url: meetingUrl,
        is_instant: true,
        link_sent_to_doctor: false,
      })
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Failed to create instant consultation');
    }

    return mapAppointmentRow(data as AppointmentRow);
  }

  /**
   * Copy meeting link to clipboard and flag link_sent_to_doctor in Supabase
   */
  async shareMeetingLink(
    appointmentId: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      const appointment = await this.getAppointment(appointmentId);
      if (!appointment) {
        return { success: false, message: 'Appointment not found' };
      }
      if (!appointment.meetingUrl) {
        return { success: false, message: 'No meeting URL available' };
      }

      const doctor = appointment.doctor;
      const message = [
        `Demo Video Room Link for ${doctor.name}:`,
        appointment.meetingUrl,
        `Reason: ${appointment.reason}`,
        `Time: ${appointment.scheduledDate} at ${appointment.scheduledTime}`,
        doctor.phone ? `Sample Phone: ${doctor.phone}` : '',
        doctor.email ? `Sample Email: ${doctor.email}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      if (navigator.clipboard) {
        await navigator.clipboard.writeText(message);
      }

      if (!isSupabaseConfigured) {
        const userId = requireDemoUserId();
        const db = loadDemoDb();
        db.appointments = db.appointments.map((a) =>
          a.id === appointmentId && a.patientId === userId ? { ...a, linkSentToDoctor: true } : a
        );
        saveDemoDb(db);
      } else {
        const { error } = await supabase
          .from('appointments')
          .update({ link_sent_to_doctor: true })
          .eq('id', appointmentId);

        if (error) {
          throw new Error(error.message);
        }
      }

      return {
        success: true,
        message: 'Meeting link copied to clipboard.',
      };
    } catch (error) {
      console.error('Failed to share meeting link:', error);
      return {
        success: false,
        message:
          error instanceof Error ? error.message : 'Failed to share meeting link',
      };
    }
  }
}

export const appointmentService = new AppointmentService();
