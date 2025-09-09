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
import {
  ArrowLeft,
  Save,
  Send,
  User,
  Ear,
  Baby,
  CheckCircle,
} from "lucide-react";

/* ---------------------- helpers ---------------------- */
const API_BASE =
  (import.meta as any)?.env?.VITE_API_BASE || "http://localhost:3000";

/** Patient id resolver:
 *  - Prefer query ?patientId=XXXX
 *  - Fallback: path like /patient/XXXX/...
 *  - Final fallback: "EM"
 */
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

/* ---------------------- component ---------------------- */
export default function LittleEarsForm() {
  const navigate = useNavigate();
  const resolvedPatientId = getPatientIdFromLocation();

  const [formData, setFormData] = useState(() => {
    // Try to load saved draft
    const saved = localStorage.getItem("littleears-draft");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return {
      // Patient Information
      patientId: resolvedPatientId,
      patientName: "Emma Martinez",
      dateOfBirth: "2019-06-15",
      assessmentDate: new Date().toISOString().split("T")[0],
      audiologist: getDefaultClinician(),
      parentName: "",
      relationship: "mother",

      // LittlEARS answers (YES/NO)
      responses: {} as Record<string, boolean>,

      // Additional Information
      hearingAidUse: "",
      dailyWearTime: "",
      additionalNotes: "",
    };
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitOk, setSubmitOk] = useState<string | null>(null);

  // LittlEARS Auditory Questionnaire Questions (35 items)
  const littleEarsQuestions = [
    "Does your child react to loud sounds?",
    "Does your child calm down at the sound of a familiar voice?",
    "Does your child smile when spoken to?",
    "Does your child listen to a voice for a longer period of time?",
    "Does your child turn in the direction of a sound?",
    "Does your child respond to his/her name?",
    "Does your child stop his/her activity when someone speaks?",
    "Does your child produce various cooing sounds?",
    "Does your child produce long strings of different sounds?",
    "Does your child vary the pitch of his/her sounds?",
    "Does your child imitate speech sounds?",
    "Does your child babble while playing alone?",
    "Does your child babble in response to speech?",
    "Does your child use different syllables when babbling?",
    "Does your child vocalize to demand something?",
    "Does your child vocalize when alone?",
    "Does your child respond to his/her own name?",
    'Does your child understand the word "no"?',
    'Does your child understand the word "bye-bye"?',
    "Does your child try to repeat words?",
    "Does your child use speech sounds while playing alone?",
    "Does your child call for people?",
    "Does your child react when called from another room?",
    "Does your child say one or more words spontaneously?",
    "Does your child use words for communication?",
    "Does your child understand simple questions?",
    'Does your child respond to questions with "yes" or "no"?',
    "Does your child understand familiar phrases?",
    'Does your child combine words meaningfully (e.g., "want milk")?',
    "Does your child ask questions using speech?",
    "Does your child participate in conversations?",
    "Does your child react to soft sounds?",
    "Does your child enjoy listening to speech?",
    "Does your child react to environmental sounds (e.g., phone, dog)?",
    "Does your child imitate simple words?",
  ];

  const updateResponse = (questionIndex: number, response: boolean) => {
    setFormData((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        [questionIndex]: response,
      },
    }));
  };

  const updateFormField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const getCompletedCount = () => Object.keys(formData.responses).length;

  const getProgressPercentage = () =>
    (getCompletedCount() / littleEarsQuestions.length) * 100;

  const calculateScore = () =>
    Object.values(formData.responses).filter(Boolean).length;

  const canSubmit = () =>
    getCompletedCount() === littleEarsQuestions.length &&
    !!formData.audiologist &&
    !!formData.parentName;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit()) return;

    setIsSubmitting(true);
    setSubmitError(null);
    setSubmitOk(null);

    const score = calculateScore();

    // Build payload for backend: /api/forms
    const payload = {
      patientId: formData.patientId, // string for now
      formType: "LITTLEEARS" as const,
      answers: {
        patientName: formData.patientName,
        dateOfBirth: formData.dateOfBirth,
        assessmentDate: formData.assessmentDate,
        audiologist: formData.audiologist,
        parentName: formData.parentName,
        relationship: formData.relationship,
        responses: formData.responses,
        hearingAidUse: formData.hearingAidUse,
        dailyWearTime: formData.dailyWearTime,
        additionalNotes: formData.additionalNotes,
      },
      score, // total YES count
    };

    try {
      const res = await fetch(`${API_BASE}/api/forms`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const detail = await res.json().catch(() => ({}));
        const msg = detail?.message || `Request failed (${res.status})`;
        throw new Error(msg);
      }

      // Clear draft on success
      localStorage.removeItem("littleears-draft");
      setSubmitOk("LittlEARS assessment saved successfully.");
      // Navigate back to patient (or caregiver portal if you prefer)
      navigate(`/patient/${formData.patientId}`);
    } catch (err: any) {
      setSubmitError(err?.message || "Failed to submit assessment.");
    } finally {
      setIsSubmitting(false);
    }
  }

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
                  LittlEARS Auditory Questionnaire
                </h1>
                <p className="text-gray-600 text-sm">
                  Parent questionnaire about your child's hearing development
                  (0–24 months)
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">
                Progress: {Math.round(getProgressPercentage())}%
              </Badge>
              <Badge variant="outline">
                Score: {calculateScore()}/{littleEarsQuestions.length}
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
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                onChange={(e) =>
                  updateFormField("assessmentDate", e.target.value)
                }
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="audiologist" className="text-sm font-medium">
                Audiologist
              </Label>
              <Input
                id="audiologist"
                value={formData.audiologist}
                onChange={(e) => updateFormField("audiologist", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="parentName" className="text-sm font-medium">
                Parent/Caregiver Name
              </Label>
              <Input
                id="parentName"
                value={formData.parentName}
                onChange={(e) => updateFormField("parentName", e.target.value)}
                className="mt-1"
                required
              />
            </div>
            <div>
              <Label htmlFor="relationship" className="text-sm font-medium">
                Relationship
              </Label>
              <Select
                value={formData.relationship}
                onValueChange={(value) =>
                  updateFormField("relationship", value)
                }
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mother">Mother</SelectItem>
                  <SelectItem value="father">Father</SelectItem>
                  <SelectItem value="guardian">Guardian</SelectItem>
                  <SelectItem value="grandparent">Grandparent</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Progress Indicator */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Assessment Progress
              </span>
              <span className="text-sm text-gray-600">
                {getCompletedCount()} of {littleEarsQuestions.length} questions
                completed
              </span>
            </div>
            <Progress value={getProgressPercentage()} className="h-2" />
          </CardContent>
        </Card>

        {/* Questions */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Ear className="h-5 w-5 text-medical-500" />
              LittlEARS Questionnaire
            </CardTitle>
            <CardDescription>
              As a parent/caregiver, please answer YES or NO for each question
              based on what you observe about your child's hearing and
              development. Answer YES only if your child demonstrates this
              behavior regularly in daily life.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {littleEarsQuestions.map((question, index) => {
                const answered = formData.responses[index] !== undefined;
                const yes = formData.responses[index] === true;
                return (
                  <div
                    key={index}
                    className="p-4 border border-gray-200 rounded-lg"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">
                          {index + 1}. {question}
                        </h4>
                      </div>
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => updateResponse(index, true)}
                          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                            yes
                              ? "bg-green-500 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          YES
                        </button>
                        <button
                          type="button"
                          onClick={() => updateResponse(index, false)}
                          className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                            answered && !yes
                              ? "bg-red-500 text-white"
                              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                          }`}
                        >
                          NO
                        </button>
                      </div>
                    </div>
                    {answered && (
                      <div className="mt-2 flex items-center gap-1 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-gray-600">Answered</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Additional Information */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Baby className="h-5 w-5 text-medical-500" />
              Additional Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="hearingAidUse" className="text-sm font-medium">
                  Hearing Aid Use
                </Label>
                <Select
                  value={formData.hearingAidUse}
                  onValueChange={(value) =>
                    updateFormField("hearingAidUse", value)
                  }
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select hearing aid use" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No hearing aids</SelectItem>
                    <SelectItem value="unilateral">
                      Unilateral hearing aid
                    </SelectItem>
                    <SelectItem value="bilateral">
                      Bilateral hearing aids
                    </SelectItem>
                    <SelectItem value="cochlear">
                      Cochlear implant(s)
                    </SelectItem>
                    <SelectItem value="mixed">
                      Mixed (hearing aid + cochlear implant)
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="dailyWearTime" className="text-sm font-medium">
                  Daily Wear Time (hours)
                </Label>
                <Input
                  id="dailyWearTime"
                  type="number"
                  min="0"
                  max="24"
                  value={formData.dailyWearTime}
                  onChange={(e) =>
                    updateFormField("dailyWearTime", e.target.value)
                  }
                  placeholder="Enter hours per day"
                  className="mt-1"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="additionalNotes" className="text-sm font-medium">
                Additional Notes
              </Label>
              <Textarea
                id="additionalNotes"
                value={formData.additionalNotes}
                onChange={(e) =>
                  updateFormField("additionalNotes", e.target.value)
                }
                placeholder="Any additional observations or comments about the child's auditory development..."
                className="mt-1 min-h-[100px]"
              />
            </div>
          </CardContent>
        </Card>

        {/* Submit Section */}
        <Card className="bg-gradient-to-r from-medical-500 to-blue-600 text-white">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-lg mb-1">
                  Assessment Complete
                </h3>
                <p className="text-blue-100 text-sm">
                  Current Score: {calculateScore()} out of{" "}
                  {littleEarsQuestions.length} questions answered YES
                </p>
              </div>
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  className="bg-white text-medical-600 border-white hover:bg-gray-100"
                  disabled={isSubmitting}
                  onClick={() => {
                    localStorage.setItem(
                      "littleears-draft",
                      JSON.stringify(formData)
                    );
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
