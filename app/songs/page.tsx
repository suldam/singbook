import { redirect } from "next/navigation";

// 노래책은 이제 루트('/')가 메인입니다.
// 기존 /songs 링크 호환을 위해 루트로 영구 리다이렉트합니다.
export default function SongsPage() {
  redirect("/");
}
