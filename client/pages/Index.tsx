import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Shield, Stethoscope, Eye, EyeOff } from "lucide-react";

export default function Index() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    console.log("Login attempt:", { email, role });

    // Navigate to appropriate dashboard based on role
    if (role === "clinician") {
      navigate("/clinician");
    } else if (role === "caregiver") {
      navigate("/caregiver/portal");
    } else {
      navigate("/dashboard");
    }
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-medical-50 via-blue-50 to-white flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-4">
            <div className="bg-medical-500 p-4 rounded-2xl shadow-lg">
              <Stethoscope className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            HealthCare Portal
          </h1>
          <p className="text-gray-600 text-sm">
            Secure access for healthcare professionals
          </p>
        </div>

        {/* Login Card */}
        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="space-y-1 pb-6">
            <div className="flex items-center gap-2 justify-center text-medical-600 mb-2">
              <Shield className="h-5 w-5" />
              <span className="text-sm font-medium">Secure Login</span>
            </div>
            <CardTitle className="text-xl text-center text-gray-900">
              Sign in to your account
            </CardTitle>
            <CardDescription className="text-center text-gray-600">
              Enter your credentials to access the healthcare system
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div className="space-y-2">
                <Label
                  htmlFor="email"
                  className="text-sm font-medium text-gray-700"
                >
                  Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your.email@hospital.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-12 text-base border-gray-200 focus:border-medical-500 focus:ring-medical-500"
                  aria-describedby="email-description"
                />
                <p id="email-description" className="sr-only">
                  Enter your professional email address
                </p>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label
                  htmlFor="password"
                  className="text-sm font-medium text-gray-700"
                >
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your secure password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="h-12 text-base border-gray-200 focus:border-medical-500 focus:ring-medical-500 pr-12"
                    aria-describedby="password-description"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-medical-500 focus:ring-offset-2 rounded-md p-1"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
                <p id="password-description" className="sr-only">
                  Enter your secure password to access the system
                </p>
              </div>

              {/* Role Selection */}
              <div className="space-y-2">
                <Label
                  htmlFor="role"
                  className="text-sm font-medium text-gray-700"
                >
                  Professional Role
                </Label>
                <Select value={role} onValueChange={setRole} required>
                  <SelectTrigger
                    id="role"
                    className="h-12 text-base border-gray-200 focus:border-medical-500 focus:ring-medical-500"
                    aria-describedby="role-description"
                  >
                    <SelectValue placeholder="Select your professional role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="clinician">
                      <div className="flex items-center gap-2">
                        <Stethoscope className="h-4 w-4 text-medical-500" />
                        <span>Clinician</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="caregiver">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-medical-500" />
                        <span>Caregiver</span>
                      </div>
                    </SelectItem>
                    <SelectItem value="admin">
                      <div className="flex items-center gap-2">
                        <Shield className="h-4 w-4 text-medical-500" />
                        <span>Admin</span>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p id="role-description" className="sr-only">
                  Select your professional role to access appropriate system
                  features
                </p>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                className="w-full h-12 text-base font-medium bg-medical-500 hover:bg-medical-600 focus:ring-medical-500 focus:ring-offset-2 transition-colors duration-200"
                disabled={isLoading || !email || !password || !role}
                aria-describedby="submit-description"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    <span>Signing in...</span>
                  </div>
                ) : (
                  "Continue"
                )}
              </Button>
              <p id="submit-description" className="sr-only">
                Submit your credentials to access the healthcare portal
              </p>
            </form>

            {/* Security Notice */}
            <div className="pt-4 border-t border-gray-100">
              <div className="flex items-start gap-3 text-xs text-gray-500">
                <Shield className="h-4 w-4 text-medical-500 mt-0.5 flex-shrink-0" />
                <p className="leading-relaxed">
                  Your connection is secured with 256-bit SSL encryption. This
                  portal is compliant with HIPAA regulations for protected
                  health information.
                </p>
              </div>
            </div>

            {/* Help Links */}
            <div className="flex justify-center gap-6 text-sm">
              <button
                type="button"
                className="text-medical-600 hover:text-medical-700 underline focus:outline-none focus:ring-2 focus:ring-medical-500 focus:ring-offset-2 rounded"
              >
                Forgot Password?
              </button>
              <button
                type="button"
                className="text-medical-600 hover:text-medical-700 underline focus:outline-none focus:ring-2 focus:ring-medical-500 focus:ring-offset-2 rounded"
              >
                Need Help?
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center mt-6 text-xs text-gray-500">
          <p>© 2024 HealthCare Portal. All rights reserved.</p>
          <p className="mt-1">For technical support, contact IT at ext. 2411</p>
        </div>
      </div>
    </div>
  );
}
