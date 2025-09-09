import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  ArrowLeft,
  Search,
  User,
  Calendar,
  Activity,
  FileText,
  Users,
  Download,
} from "lucide-react";

interface Patient {
  id: string;
  name: string;
  age: string;
  lastAssessment: string;
  assessmentCount: number;
  status: string;
}

export default function ReportPatientSelection() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");

  // Get all patients including new ones from localStorage
  const getAllPatients = (): Patient[] => {
    const defaultPatients: Patient[] = [
      {
        id: "EM",
        name: "Emma Martinez",
        age: "4 years 7 months",
        lastAssessment: "2 days ago",
        assessmentCount: 5,
        status: "active",
      },
      {
        id: "LK",
        name: "Liam Kim",
        age: "7 years 3 months",
        lastAssessment: "1 week ago",
        assessmentCount: 8,
        status: "active",
      },
      {
        id: "MR",
        name: "Maya Rodriguez",
        age: "3 years 11 months",
        lastAssessment: "3 days ago",
        assessmentCount: 3,
        status: "active",
      },
      {
        id: "JS",
        name: "James Smith",
        age: "6 years 1 month",
        lastAssessment: "1 week ago",
        assessmentCount: 7,
        status: "active",
      },
      {
        id: "AW",
        name: "Aisha Wilson",
        age: "5 years 5 months",
        lastAssessment: "4 days ago",
        assessmentCount: 6,
        status: "active",
      },
      {
        id: "CL",
        name: "Connor Lee",
        age: "4 years 10 months",
        lastAssessment: "2 weeks ago",
        assessmentCount: 4,
        status: "active",
      },
    ];

    // Add patients from localStorage
    const additionalPatients = localStorage.getItem("additionalPatients");
    if (additionalPatients) {
      const parsed = JSON.parse(additionalPatients);
      parsed.forEach((p: any) => {
        // Check assessment count for this patient
        const assessmentData = JSON.parse(
          localStorage.getItem(`assessments_${p.id}`) || "[]",
        );
        const lastAssessmentDate =
          assessmentData.length > 0
            ? new Date(
                assessmentData[assessmentData.length - 1].datetime ||
                  assessmentData[assessmentData.length - 1].date,
              ).toLocaleDateString()
            : "No assessments yet";

        defaultPatients.push({
          id: p.id,
          name: p.name,
          age: p.age || "Age not set",
          lastAssessment:
            assessmentData.length > 0
              ? lastAssessmentDate
              : "No assessments yet",
          assessmentCount: assessmentData.length,
          status: "active",
        });
      });
    }

    // Update assessment counts for all patients from localStorage
    return defaultPatients.map((patient) => {
      const assessmentData = JSON.parse(
        localStorage.getItem(`assessments_${patient.id}`) || "[]",
      );
      if (assessmentData.length > 0) {
        const lastAssessment = assessmentData[assessmentData.length - 1];
        const lastDate = new Date(
          lastAssessment.datetime || lastAssessment.date,
        );
        const daysAgo = Math.floor(
          (Date.now() - lastDate.getTime()) / (1000 * 60 * 60 * 24),
        );
        let lastAssessmentText = "";
        if (daysAgo === 0) lastAssessmentText = "Today";
        else if (daysAgo === 1) lastAssessmentText = "Yesterday";
        else if (daysAgo < 7) lastAssessmentText = `${daysAgo} days ago`;
        else if (daysAgo < 30)
          lastAssessmentText = `${Math.floor(daysAgo / 7)} weeks ago`;
        else lastAssessmentText = `${Math.floor(daysAgo / 30)} months ago`;

        return {
          ...patient,
          lastAssessment: lastAssessmentText,
          assessmentCount: assessmentData.length,
        };
      }
      return patient;
    });
  };

  const allPatients = getAllPatients();

  const filteredPatients = allPatients.filter((patient) =>
    patient.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const handlePatientSelect = (patientId: string) => {
    navigate(`/reports/generate/${patientId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to="/clinician">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Dashboard
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Select Patient for Report Generation
                </h1>
                <p className="text-gray-600 text-sm">
                  Choose a patient to generate their clinical report
                </p>
              </div>
            </div>
            <Badge variant="secondary">
              <Users className="h-4 w-4 mr-1" />
              {allPatients.length} Patients
            </Badge>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Search */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search patients by name..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </CardContent>
        </Card>

        {/* Patient Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPatients.map((patient) => (
            <Card
              key={patient.id}
              className="hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => handlePatientSelect(patient.id)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Avatar>
                      <AvatarFallback className="bg-medical-100 text-medical-600">
                        {patient.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-lg">{patient.name}</CardTitle>
                      <CardDescription>{patient.age}</CardDescription>
                    </div>
                  </div>
                  <Badge
                    variant={
                      patient.status === "active" ? "default" : "secondary"
                    }
                  >
                    {patient.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      Last Assessment:
                    </span>
                    <span className="font-medium">
                      {patient.lastAssessment}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Activity className="h-3 w-3" />
                      Total Assessments:
                    </span>
                    <Badge variant="outline">{patient.assessmentCount}</Badge>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <FileText className="h-3 w-3" />
                      Report Available:
                    </span>
                    <span className="text-green-600 font-medium">
                      {patient.assessmentCount > 0 ? "Yes" : "Pending"}
                    </span>
                  </div>
                </div>
                <Button
                  className="w-full mt-4"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePatientSelect(patient.id);
                  }}
                  disabled={patient.assessmentCount === 0}
                >
                  <Download className="h-4 w-4 mr-2" />
                  {patient.assessmentCount > 0
                    ? "Generate Report"
                    : "No Data Available"}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredPatients.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <User className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No patients found
              </h3>
              <p className="text-gray-600">
                {searchTerm
                  ? `No patients match "${searchTerm}"`
                  : "No patients available"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
