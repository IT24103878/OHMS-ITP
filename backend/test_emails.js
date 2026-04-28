require('dotenv').config();
const { sendDoctorApprovalEmail, sendAppointmentBookingEmail, sendAppointmentConfirmationEmail } = require('./config/email');

const testEmail = 'kavindujayasingheit@gmail.com';

const runTests = async () => {
  console.log('🚀 Starting Email Tests...');

  const dummyDoctor = {
    fullName: 'Dr. John Doe',
    email: testEmail,
    specialization: 'Cardiology',
    licenseNumber: 'DOC12345'
  };

  const dummyPatient = {
    fullName: 'Jane Smith',
    email: testEmail
  };

  const dummyAppointment = {
    ticketNumber: 42,
    appointmentDate: new Date(Date.now() + 86400000 * 2), // 2 days from now
    doctorName: 'Dr. John Doe',
    department: 'Cardiology'
  };

  console.log('\n1️⃣ Testing Doctor Approval Email...');
  const res1 = await sendDoctorApprovalEmail(dummyDoctor);
  console.log('Result:', res1.success ? '✅ Success' : '❌ Failed: ' + res1.error);

  console.log('\n2️⃣ Testing Appointment Booking Email...');
  const res2 = await sendAppointmentBookingEmail(dummyPatient, dummyAppointment);
  console.log('Result:', res2.success ? '✅ Success' : '❌ Failed: ' + res2.error);

  console.log('\n3️⃣ Testing Appointment Reminder (Confirm Before) Email...');
  const res3 = await sendAppointmentConfirmationEmail(dummyPatient, dummyAppointment);
  console.log('Result:', res3.success ? '✅ Success' : '❌ Failed: ' + res3.error);

  console.log('\n✨ All tests initiated. Please check ' + testEmail);
  process.exit(0);
};

runTests();
