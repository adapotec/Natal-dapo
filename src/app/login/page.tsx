import { getPortalPhotos } from "@/lib/media/portalPhotos";
import { LoginClient } from "@/components/auth/LoginClient";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const photos = getPortalPhotos();
  return <LoginClient bgPhotoSrc={photos.loginBg} />;
}
