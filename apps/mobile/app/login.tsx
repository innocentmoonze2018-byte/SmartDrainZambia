import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Field, PrimaryButton, Screen } from "../components/ui";
import { requireSupabase } from "../lib/supabase";
import { colors } from "../lib/theme";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function login() {
    setError(""); setLoading(true);
    try {
      const { error: authError } = await requireSupabase().auth.signInWithPassword({ email: email.trim(), password });
      if (authError) throw authError;
      router.replace("/(tabs)");
    } catch (authError) { setError(authError instanceof Error ? authError.message : "Login failed."); }
    finally { setLoading(false); }
  }

  return <Screen><BrandHeader title="Welcome back" subtitle="Log in to submit and track your own reports." /><View style={{ backgroundColor: colors.white, borderColor: colors.lightGrey, borderWidth: 1, borderRadius: 10, padding: 18 }}>
    <Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
    <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" />
    {error ? <Text role="alert" style={{ color: colors.red, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{error}</Text> : null}
    <PrimaryButton title="Log in" onPress={login} loading={loading} />
    <View style={{ marginTop: 12, alignItems: "center" }}><Text style={{ color: colors.teal, fontSize: 13, fontWeight: "700" }} onPress={() => router.push("/recover")}>Forgot password?</Text></View>
    <View style={{ marginTop: 18, alignItems: "center" }}><Text style={{ color: colors.slate, fontSize: 13 }} onPress={() => router.push("/register")}>New to SmartDrain? <Text style={{ color: colors.teal, fontWeight: "700" }}>Create an account</Text></Text></View>
  </View></Screen>;
}
