import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { BrandHeader, Field, PrimaryButton, Screen } from "../components/ui";
import { useAuth } from "../components/auth-provider";
import { requireSupabase } from "../lib/supabase";
import { colors } from "../lib/theme";

export default function SettingsScreen() {
  const { user } = useAuth();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { setFullName(user?.user_metadata.full_name ?? ""); }, [user]);
  async function save() {
    if (!user) return;
    setSaving(true); setError(""); setMessage("");
    try {
      const { error: updateError } = await requireSupabase().from("profiles").update({ full_name: fullName.trim(), phone: phone.trim() || null }).eq("id", user.id);
      if (updateError) throw updateError;
      setMessage("Profile saved.");
    } catch (saveError) { setError(saveError instanceof Error ? saveError.message : "Could not save settings."); }
    finally { setSaving(false); }
  }
  return <Screen><BrandHeader title="Settings" subtitle="Manage your community profile." /><View style={{ backgroundColor: colors.white, borderRadius: 10, borderWidth: 1, borderColor: colors.lightGrey, padding: 18 }}><Field label="Full name" value={fullName} onChangeText={setFullName} /><Field label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />{error ? <Text style={{ color: colors.red, marginBottom: 12 }}>{error}</Text> : null}{message ? <Text style={{ color: colors.green, marginBottom: 12 }}>{message}</Text> : null}<PrimaryButton title="Save profile" onPress={save} loading={saving} /></View><Text style={{ color: colors.slate, fontSize: 12, lineHeight: 18, marginTop: 18 }}>Role changes are restricted to system administrators. Contact details are not included in public map responses.</Text></Screen>;
}
