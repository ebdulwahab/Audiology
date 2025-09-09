import "./global.css";

import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { TooltipProvider } from "./components/ui/tooltip";
import { Toaster } from "./components/ui/toaster";
import { Toaster as Sonner } from "./components/ui/sonner";

import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import ClinicianDashboard from "./pages/ClinicianDashboard";
import PatientProfile from "./pages/PatientProfile";
import PedAMPAssessment from "./pages/PedAMPAssessment";
import CaregiverFollowUp from "./pages/CaregiverFollowUp";
import OutcomeTracker from "./pages/OutcomeTracker";
import ReportGeneration from "./pages/ReportGeneration";
import FamilyProgressReport from "./pages/FamilyProgressReport";
import LittleEarsForm from "./pages/LittleEarsForm";
import PeachForm from "./pages/PeachForm";
import UwoPedAmpForm from "./pages/UwoPedAmpForm";
import CaregiverPortal from "./pages/CaregiverPortal";
import FormsAccess from "./pages/FormsAccess";
import PatientsList from "./pages/PatientsList";
import AssessmentsList from "./pages/AssessmentsList";
import PatientSelection from "./pages/PatientSelection";
import ReportPatientSelection from "./pages/ReportPatientSelection";
import AppointmentScheduling from "./pages/AppointmentScheduling";
import FollowUpAlerts from "./pages/FollowUpAlerts";
import NotFound from "./pages/NotFound";
import AbrForm from "./pages/AbrForm";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Home / Dashboards */}
          <Route path="/" element={<Index />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/clinician" element={<ClinicianDashboard />} />

          {/* Patients */}
          <Route path="/patients" element={<PatientsList />} />
          <Route path="/patient/:id" element={<PatientProfile />} />
          <Route path="/patient-selection" element={<PatientSelection />} />

          {/* Assessments & Reports */}
          <Route path="/assessments" element={<AssessmentsList />} />
          <Route path="/assessment/pedamp" element={<PedAMPAssessment />} />
          <Route path="/reports/generate" element={<ReportGeneration />} />
          <Route path="/reports/generate/:patientId" element={<ReportGeneration />} />
          <Route path="/report-patient-selection" element={<ReportPatientSelection />} />

          {/* Caregiver / Outcome / Appointments */}
          <Route path="/caregiver/portal" element={<CaregiverPortal />} />
          <Route path="/caregiver/followup" element={<CaregiverFollowUp />} />
          <Route path="/outcome-tracker" element={<OutcomeTracker />} />
          <Route path="/outcome-tracker/:patientId" element={<OutcomeTracker />} />
          <Route path="/family-progress" element={<FamilyProgressReport />} />
          <Route path="/family-progress/:patientId" element={<FamilyProgressReport />} />
          <Route path="/appointments" element={<AppointmentScheduling />} />
          <Route path="/follow-up-alerts" element={<FollowUpAlerts />} />

          {/* Forms */}
          <Route path="/forms" element={<FormsAccess />} />
          <Route path="/forms/littleears" element={<LittleEarsForm />} />
          <Route path="/forms/peach" element={<PeachForm />} />
          <Route path="/forms/uwo-pedamp" element={<UwoPedAmpForm />} />
          <Route path="/forms/abr" element={<AbrForm />} />
          <Route path="/abrform" element={<AbrForm />} />

          {/* Catch-all */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

createRoot(document.getElementById("root")!).render(<App />);
