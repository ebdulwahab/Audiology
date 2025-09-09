import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Heart,
  FileText,
  Baby,
  Volume2,
  Ear,
  Clock,
  Users,
} from "lucide-react";

export default function FormsAccess() {
  const availableForms = [
    {
      id: "littlears",
      title: "LittlEARS Auditory Questionnaire",
      description:
        "For parents of infants and toddlers (0-24 months). 35 questions about your child's hearing and auditory development.",
      icon: Baby,
      estimatedTime: "10-15 minutes",
      route: "/forms/littlears",
      ageRange: "0-24 months",
      color: "bg-purple-100 text-purple-700",
    },
    {
      id: "peach",
      title: "PEACH Questionnaire",
      description:
        "Parents' Evaluation of Aural/oral performance. 11 questions about your child's communication and hearing performance.",
      icon: Ear,
      estimatedTime: "5-10 minutes",
      route: "/forms/peach",
      ageRange: "All ages",
      color: "bg-blue-100 text-blue-700",
    },
    {
      id: "pedamp",
      title: "UWO PedAMP Questionnaire",
      description:
        "Amplification Benefit Assessment. 11 questions about your child's hearing aid satisfaction and benefits.",
      icon: Volume2,
      estimatedTime: "10-15 minutes",
      route: "/forms/abr",
      ageRange: "Hearing aid users",
      color: "bg-green-100 text-green-700",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50">
      {/* Header */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <div className="text-center">
            <div className="flex justify-center mb-4">
              <div className="bg-medical-500 p-4 rounded-2xl shadow-lg">
                <Heart className="h-8 w-8 text-white" />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Parent & Caregiver Forms
            </h1>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Help us provide the best care for your child by completing these
              questionnaires. Your observations at home are invaluable for
              understanding your child's progress.
            </p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Introduction */}
        <Card className="mb-8 bg-gradient-to-r from-blue-100 to-purple-100 border-0">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="text-4xl mb-3">👨‍👩‍👧‍👦</div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                Thank you for taking the time to help your child!
              </h2>
              <p className="text-gray-700">
                These forms help audiologists understand how your child is
                developing and how their hearing devices are working. Each form
                takes just a few minutes to complete.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Forms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          {availableForms.map((form) => {
            const Icon = form.icon;
            return (
              <Card
                key={form.id}
                className="hover:shadow-lg transition-shadow duration-200"
              >
                <CardHeader className="pb-4">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg ${form.color}`}>
                      <Icon className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <CardTitle className="text-lg leading-tight">
                        {form.title}
                      </CardTitle>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="outline" className="text-xs">
                          <Clock className="h-3 w-3 mr-1" />
                          {form.estimatedTime}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {form.ageRange}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <CardDescription className="text-sm mb-4">
                    {form.description}
                  </CardDescription>
                  <Link to={form.route}>
                    <Button className="w-full bg-medical-500 hover:bg-medical-600">
                      <FileText className="h-4 w-4 mr-2" />
                      Start Questionnaire
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Instructions */}
        <Card className="mb-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-medical-500" />
              How to Complete the Forms
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  📝 Before You Start
                </h3>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>
                      Set aside 10-15 minutes in a quiet space without
                      distractions
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>
                      Think about your child's behavior over the past few weeks
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>
                      Answer based on what you typically observe at home
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500">✓</span>
                    <span>
                      If unsure about a question, choose your best estimate
                    </span>
                  </li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-gray-900 mb-3">
                  🤔 Need Help?
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <h4 className="font-medium text-yellow-800 mb-1">
                      Questions about the forms?
                    </h4>
                    <p className="text-yellow-700">
                      Call our office at{" "}
                      <strong className="font-semibold">(555) 123-4567</strong>{" "}
                      and we'll be happy to help you.
                    </p>
                  </div>
                  <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-medium text-blue-800 mb-1">
                      Technical difficulties?
                    </h4>
                    <p className="text-blue-700">
                      Email us at{" "}
                      <strong className="font-semibold">
                        support@pediatricaudio.com
                      </strong>{" "}
                      for technical support.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Privacy Notice */}
        <Card className="bg-gray-50 border-gray-200">
          <CardContent className="p-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-2xl">🔒</span>
              <h3 className="font-semibold text-gray-900">
                Your Privacy is Protected
              </h3>
            </div>
            <p className="text-sm text-gray-600 max-w-2xl mx-auto">
              All information you provide is secure and confidential. It will
              only be used by your child's healthcare team to improve their
              care. We follow all HIPAA privacy regulations to protect your
              family's information.
            </p>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>© 2024 PediAudio Pro. All rights reserved.</p>
          <p className="mt-1">
            For support, contact us at (555) 123-4567 or
            support@pediatricaudio.com
          </p>
        </div>
      </main>
    </div>
  );
}
