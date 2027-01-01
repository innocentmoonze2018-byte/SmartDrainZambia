import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Field, PrimaryButton, Screen } from "../components/ui";
import { requireSupabase } from "../lib/supabase";
import { colors } from "../lib/theme";

export default function RegisterScreen() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function register() {
    setError(""); setMessage(""); setLoading(true);
    try {
      if (password.length < 8) throw new Error("Use a password of at least 8 characters.");
      const { data, error: authError } = await requireSupabase().auth.signUp({ email: email.trim(), password, options: { data: { full_name: fullName.trim() } } });
      if (authError) throw authError;
      if (data.session) router.replace("/(tabs)");
      else setMessage("Check your email to confirm your account, then log in.");
    } catch (authError) { setError(authError instanceof Error ? authError.message : "Registration failed."); }
    finally { setLoading(false); }
  }

  return <Screen><BrandHeader title="Create your account" subtitle="Community registration does not grant engineering or administrative roles." /><View style={{ backgroundColor: colors.white, borderColor: colors.lightGrey, borderWidth: 1, borderRadius: 10, padding: 18 }}><Field label="Full name" value={fullName} onChangeText={setFullName} autoComplete="name" /><Field label="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" /><Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />{error ? <Text style={{ color: colors.red, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{error}</Text> : null}{message ? <Text style={{ color: colors.green, fontSize: 13, lineHeight: 20, marginBottom: 14 }}>{message}</Text> : null}<PrimaryButton title="Create account" onPress={register} loading={loading} /><View style={{ marginTop: 18, alignItems: "center" }}><Text style={{ color: colors.slate, fontSize: 13 }} onPress={() => router.push("/login")}>Already registered? <Text style={{ color: colors.teal, fontWeight: "700" }}>Log in</Text></Text></View></View></Screen>;
}
