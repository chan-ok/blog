// 클라이언트에는 클릭 전까지 주소를 직렬화하지 않는다. mailto 쿼리와 제어 문자를 허용하지 않는다.
export function getContactEmail() {
  const email = process.env.CONTACT_EMAIL?.trim();
  if (
    !email ||
    email.length > 254 ||
    !/^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)
  )
    return null;
  return email;
}
