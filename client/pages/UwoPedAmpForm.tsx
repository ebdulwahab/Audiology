import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Badge } from "../components/ui/badge";
import { Progress } from "../components/ui/progress";
import { Separator } from "../components/ui/separator";
import { ArrowLeft, Save, Send, User, Volume2, CheckCircle } from "lucide-react";

/* ---------------------- helpers ---------------------- */
const API_BASE: string =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

function getPatientIdFromLocation(): string {
  try {
    const url = new URL(window.location.href);
    const q = url.searchParams.get("patientId");
    if (q) return q;
    const parts = window.location.pathname.split("/").filter(Boolean);
    const i = parts.indexOf("patient");
    if (i !== -1 && parts[i + 1]) return parts[i + 1];
  } catch {}
  return "EM";
}

function getDefaultClinician() {
  return "Clinician";
}

/* ---------------------- types ---------------------- */
type LikertValue = 1 | 2 | 3 | 4 | 5;
type ResponsesMap = Record<number, LikertValue>;

type Question =
  | { id: number; type: "numeric"; question: string; field: "monthsWithCurrentHearingAids" }
  | {
      id: number;
      type: "select";
      question: string;
      field: "dailyWearTime";
      options: string[];
    }
  | { id: number; type: "likert"; question: string }
  | { id: number; type: "longText"; question: string; field: "improvementSuggestions" };

interface UwoState {
  patientId: string;
  patientName: string;
  dateOfBirth: string;
  assessmentDate: string;
  audiologist: string;

  monthsWithCurrentHearingAids: string;
  dailyWearTime: string;
  responses: ResponsesMap;
  improvementSuggestions: string;
}

/* ---------------------- component ---------------------- */
export default function UwoPedAmpForm() {
  const navigate = useNavigate();
  const resolvedPatientId = getPatientIdFromLocation();

  const [formData, setFormData] = useState<UwoState>(() => {
    const saved = localStorage.getItem("uwo-pedamp-draft");
    if (saved) {
      try {
        return JSON.parse(saved) as UwoState;
      } catch {}
    }
    return {
      patientId: resolvedPatientId,
      patientName: "Emma Martinez",
      dateOfBirth: "2019-06-15",
      assessmentDate: new Date().toISOString().split("T")[0],
      audiologist: getDefaultClinician(),

      monthsWithCurrentHearingAids: "",
      dailyWearTime: "",
      responses: {},
      improvementSuggestions: "",
    };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);

  // UWO Infant Hearing Program Amplification Benefit Questionnaire (PedAMP v1)
  const uwoPedAmpQuestions: Question[] = [
    {
      id: 1,
      question:
        "About how many MONTHS ago was your child first fitted with the PRESENT hearing aids?",
      type: "numeric",
      field: "monthsWithCurrentHearingAids",
    },
    {
      id: 2,
      question: "How much does your child wear his/her hearing aids in a typical day?",
      type: "select",
      field: "dailyWearTime",
      options: ["Not at all", "Less than 1 hour", "1 to 4 hours", "4 to 8 hours", "Always"],
    },
    { id: 3, question: "Your child is happy to wear the hearing aids.", type: "likert" },
    {
      id: 4,
      question: "Overall, how often do you think your child hears sounds with the hearing aids?",
      type: "likert",
    },
    {
      id: 5,
      question: "How often do you think your child hears soft sounds with the hearing aids?",
      type: "likert",
    },
    {
      id: 6,
      question:
        "How often is your child uncomfortable with loud sounds with the hearing aids?",
      type: "likert",
    },
    {
      id: 7,
      question:
        "Can you tell if/when the hearing aids are not working? (e.g., whistling, no sound)",
      type: "likert",
    },
    {
      id: 8,
      question: "Do you know how to fix problems with the hearing aids when they occur?",
      type: "likert",
    },
    {
      id: 9,
      question: "Considering everything, do you think the hearing aids are worth the trouble?",
      type: "likert",
    },
    {
      id: 10,
      question:
        "Considering everything, how satisfied are you with the hearing aid services you have received for your child in the Infant Hearing Program?",
      type: "likert",
    },
    {
      id: 11,
      question: "Could the hearing aid services for your child be better? Please tell us how.",
      type: "longText",
      field: "improvementSuggestions",
    },
  ];

  const likertOptions: { value: LikertValue; label: string }[] = [
    { value: 1, label: "Never" },
    { value: 2, label: "Rarely" },
    { value: 3, label: "Sometimes" },
    { value: 4, label: "Most of the time" },
    { value: 5, label: "Always" },
  ];

  /* ---------------------- state helpers ---------------------- */
  const updateResponse = (questionId: number, response: LikertValue) => {
    setFormData((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        [questionId]: response,
      },
    }));
  };

  const updateFormField = (field: keyof UwoState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getLikertQuestions = () => uwoPedAmpQuestions.filter((q) => q.type === "likert");

  const getCompletedLikertCount = () =>
    getLikertQuestions().filter((q) => formData.responses[q.id] !== undefined).length;

  const getProgressPercentage = () => {
    const totalRequired = getLikertQuestions().length + 2; // numeric + select
    const completed =
      getCompletedLikertCount() +
      (formData.monthsWithCurrentHearingAids ? 1 : 0) +
      (formData.dailyWearTime ? 1 : 0);
    return (completed / totalRequired) * 100;
  };

  const calculateAverageScore = (): number => {
    const vals: number[] = Object.values(formData.responses).map((v) =>
      typeof v === "number" ? v : Number(v)
    );
    if (vals.length === 0) return 0;
    const sum = vals.reduce((acc: number, v: number) => acc + v, 0);
    return sum / vals.length;
  };

  const canSubmit = (): boolean =>
    getCompletedLikertCount() === getLikertQuestions().length &&
    !!formData.monthsWithCurrentHearingAids &&
    !!formData.dailyWearTime &&
    !!formData.audiologist;

  const getScoreInterpretation = (
    score: number
  ): { text: string; color: string } => {
    if (score >= 4.5) return { text: "Excellent Benefit", color: "text-green-600" };
    if (score >= 3.5) return { text: "Good Benefit", color: "text-blue-600" };
    if (score >= 2.5) return { text: "Moderate Benefit", color: "text-yellow-600" };
    if (score >= 1.5) return { text: "Limited Benefit", color: "text-orange-600" };
    return { text: "Poor Benefit", color: "text-red-600" };
  };

  /* ---------------------- submit ---------------------- */
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitOk(null);

    const averageScore = Number(calculateAverageScore().toFixed(2));

    const payload = {
      patientId: formData.patientId,
      formType: "UWO_PEDAMP" as const,
      answers: {
        patientName: formData.patientName,
        dateOfBirth: formData.dateOfBirth,
        assessmentDate: formData.assessmentDate,
        audiologist: formData.audiologist,
        monthsWithCurrentHearingAids: formData.monthsWithCurrentHearingAids,
        dailyWearTime: formData.dailyWearTime,
        responses: formData.responses,
        improvementSuggestions: formData.improvementSuggestions,
      },
      score: averageScore,
    };

    try {
      const res = await fetch(`${API_BASE}/api/forms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        const msg = (detail && detail.message) || `Request failed (${res.status})`;
        throw new Error(msg);
      }

      localStorage.removeItem("uwo-pedamp-draft");
      setSubmitOk("UWO PedAMP assessment saved successfully.");
      navigate(`/patient/${formData.patientId}`);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Failed to submit assessment.";
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ---------------------- UI ---------------------- */
  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 to-blue-50">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link to={`/patient/${formData.patientId}`}>
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Patient Profile
                </Button>
              </Link>
              <Separator orientation="vertical" className="h-6" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  UWO Infant Hearing Program
                </h1>
                <p className="text-gray-600 text-sm">
                  Parent questionnaire about your child's hearing aid benefits (PedAMP v1)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">
                Progress: {Math.round(getProgressPercentage())}%
              </Badge>
              <Badge variant="outline">
                Avg Score: {calculateAverageScore().toFixed(1)}/5.0
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Patient Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-medical-500" />
              Patient & Assessment Information
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="patientId" className="text-sm font-medium">
                Patient ID
              </Label>
              <Input
                id="patientId"
                value={formData.patientId}
                onChange={(e) => updateFormField("patientId", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="patientName" className="text-sm font-medium">
                Patient Name
              </Label>
              <Input
                id="patientName"
                value={formData.patientName}
                onChange={(e) => updateFormField("patientName", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="dateOfBirth" className="text-sm font-medium">
                Date of Birth
              </Label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => updateFormField("dateOfBirth", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="assessmentDate" className="text-sm font-medium">
                Assessment Date
              </Label>
              <Input
                id="assessmentDate"
                type="date"
                value={formData.assessmentDate}
                onChange={(e) => updateFormField("assessmentDate", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="audiologist" className="text-sm font-medium">
                Audiologist Name
              </Label>
              <Input
                id="audiologist"
                value={formData.audiologist}
                onChange={(e) => updateFormField("audiologist", e.target.value)}
                className="mt-1"
                required
              />
            </div>
          </CardContent>
        </Card>

        {/* Progress Indicator */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Assessment Progress</span>
              <span className="text-sm text-gray-600">
                {getCompletedLikertCount() +
                  (formData.monthsWithCurrentHearingAids ? 1 : 0) +
                  (formData.dailyWearTime ? 1 : 0)}{" "}
                of {getLikertQuestions().length + 2} questions completed
              </span>
            </div>
            <Progress value={getProgressPercentage()} className="h-2" />
          </CardContent>
        </Card>

        {/* Questionnaire */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Volume2 className="h-5 w-5 text-medical-500" />
              UWO PedAMP Questionnaire
            </CardTitle>
            <CardDescription>
              As a parent/caregiver, please answer all questions about your child's hearing
              aid use and the benefits you observe.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {uwoPedAmpQuestions.map((question) => (
                <div key={question.id} className="p-4 border border-gray-200 rounded-lg">
                  <h4 className="text-sm font-medium text-gray-900 mb-3">
                    {question.id}. {question.question}
                  </h4>

                  {question.type === "numeric" && (
                    <div className="max-w-xs">
                      <Input
                        type="number"
                        min="0"
                        value={formData.monthsWithCurrentHearingAids}
                        onChange={(e) =>
                          updateFormField("monthsWithCurrentHearingAids", e.target.value)
                        }
                        placeholder="Enter number of months"
                        className="mt-1"
                      />
                      {formData.monthsWithCurrentHearingAids && (
                        <div className="mt-2 flex items-center gap-1 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-gray-600">
                            Answered: {formData.monthsWithCurrentHearingAids} months
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {question.type === "select" && (
                    <div className="max-w-xs">
                      <Select
                        value={formData.dailyWearTime}
                        onValueChange={(value) => updateFormField("dailyWearTime", value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue placeholder="Select wear time" />
                        </SelectTrigger>
                        <SelectContent>
                          {question.options.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {formData.dailyWearTime && (
                        <div className="mt-2 flex items-center gap-1 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-gray-600">Answered: {formData.dailyWearTime}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {question.type === "likert" && (
                    <div>
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                        {likertOptions.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => updateResponse(question.id, option.value)}
                            className={`p-3 rounded-md text-sm font-medium transition-colors border ${
                              formData.responses[question.id] === option.value
                                ? "bg-medical-500 text-white border-medical-500"
                                : "bg-white text-gray-700 border-gray-200 hover:bg-gray-50"
                            }`}
                          >
                            <div className="text-center">
                              <div className="font-semibold">{option.value}</div>
                              <div className="text-xs mt-1">{option.label}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                      {formData.responses[question.id] !== undefined && (
                        <div className="mt-2 flex items-center gap-1 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-gray-600">
                            Answered:{" "}
                            {
                              likertOptions.find(
                                (opt) => opt.value === formData.responses[question.id]
                              )?.label
                            }{" "}
                            ({formData.responses[question.id]}/5)
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {question.type === "longText" && (
                    <div>
                      <Textarea
                        value={formData.improvementSuggestions}
                        onChange={(e) =>
                          updateFormField("improvementSuggestions", e.target.value)
                        }
                        placeholder="Please provide your suggestions for improvement..."
                        className="mt-1 min-h-[100px]"
                      />
                      {formData.improvementSuggestions && (
                        <div className="mt-2 flex items-center gap-1 text-sm">
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          <span className="text-gray-600">
                            Response provided ({formData.improvementSuggestions.length}{" "}
                            characters)
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Submit Section */}
        <Card className="bg-gradient-to-r from-medical-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg mb-1">Assessment Complete</h3>
                <p className="text-blue-100 text-sm">
                  Average Score: {calculateAverageScore().toFixed(1)}/5.0
                  {calculateAverageScore() > 0 && (
                    <span className="ml-2">
                      ({getScoreInterpretation(calculateAverageScore()).text})
                    </span>
                  )}
                </p>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="bg-white text-medical-600 border-white hover:bg-gray-100"
                  disabled={isSubmitting}
                  onClick={() => {
                    localStorage.setItem("uwo-pedamp-draft", JSON.stringify(formData));
                    setSubmitOk("Draft saved locally on this device.");
                    setSubmitError(null);
                  }}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Save Draft
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={!canSubmit() || isSubmitting}
                  className="bg-white text-medical-600 hover:bg-gray-100"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin h-4 w-4 border-2 border-medical-600 border-t-transparent rounded-full mr-2" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Submit Assessment
                    </>
                  )}
                </Button>
              </div>
            </div>
            {!canSubmit() && !isSubmitting && (
              <p className="text-blue-200 text-sm mt-2">
                Please complete all questions and required fields to submit.
              </p>
            )}
            {submitOk && <p className="text-white text-sm mt-2">{submitOk}</p>}
            {submitError && (
              <p className="text-red-200 text-sm mt-2">Error: {submitError}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
