import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../routes/AuthContext";
import { registerPush } from "../../service/pushService";

/** Renders nothing. Put it once inside your Router + AuthProvider. */
export default function PushSetup() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const uid = user?.uid;

  useEffect(() => {
    if (uid) void registerPush(uid, (link) => navigate(link));
  }, [uid, navigate]);

  return null;
}
