/**
 * Passwords that follow every rule but are among the first ones that people guess, in lower case. Entries that the
 * rules reject anyway are left out. Based on the NCSC list of the 100,000 most used passwords, plus common words with
 * the usual endings.
 */
export const COMMON_PASSWORDS: ReadonlySet<string> = new Set(
  `
  !qaz1qaz !qaz2wsx !qazxsw2 !qazzaq1 #1babygirl #1baller #1hottie #1player #1princess #1stunna #1stunner 1q2w3e4r!
  1q2w3e4r5t! 1qaz!qaz 1qaz2wsx! 1qaz2wsx@ 1qaz@wsx 1qazxsw@ 1qazzaq! a1b2c3d4! aa123456! aa123456@ aa@123456
  abc!@#123 abc#1234 abc123!@# abc1234! abc12345! abc123456! abc@1234 abc@12345 abc@123456 abcd!123 abcd!@#123
  abcd#123 abcd#1234 abcd123! abcd123!@# abcd123# abcd1234! abcd12345! abcd123@ abcd@123 abcd@1234 abcd@12345 abcd_123
  admin!123 admin!@#123 admin#123 admin#1234 admin12! admin123! admin123!@# admin123# admin1234! admin12345! admin123@
  admin12@ admin@12 admin@123 admin@1234 admin@12345 admin_123 administrator!1 administrator#1 administrator1!
  administrator1# administrator1* administrator12! administrator12@ administrator1? administrator1@ administrator@1
  administrator@12 administrator_1 america#1 asdf1234! asdf@1234 autumn!1 autumn!123 autumn!@#123 autumn#1 autumn#123
  autumn#1234 autumn1! autumn1# autumn1* autumn12! autumn123! autumn123!@# autumn123# autumn1234! autumn12345!
  autumn123@ autumn12@ autumn1? autumn1@ autumn@1 autumn@12 autumn@123 autumn@1234 autumn@12345 autumn_1 autumn_123
  babygirl#1 baseball!1 baseball!123 baseball!@#123 baseball#1 baseball#123 baseball#1234 baseball1! baseball1#
  baseball1* baseball12! baseball123! baseball123!@# baseball123# baseball1234! baseball12345! baseball123@
  baseball12@ baseball1? baseball1@ baseball@1 baseball@12 baseball@123 baseball@1234 baseball@12345 baseball_1
  baseball_123 batman!1 batman!123 batman!@#123 batman#1 batman#123 batman#1234 batman1! batman1# batman1* batman12!
  batman123! batman123!@# batman123# batman1234! batman12345! batman123@ batman12@ batman1? batman1@ batman@1
  batman@12 batman@123 batman@1234 batman@12345 batman_1 batman_123 bigbad#13 blink-182 changeme!1 changeme!123
  changeme!@#123 changeme#1 changeme#123 changeme#1234 changeme1! changeme1# changeme1* changeme12! changeme123!
  changeme123!@# changeme123# changeme1234! changeme12345! changeme123@ changeme12@ changeme1? changeme1@ changeme@1
  changeme@12 changeme@123 changeme@1234 changeme@12345 changeme_1 changeme_123 chivas#1 company!1 company!123
  company!@#123 company#1 company#123 company#1234 company1! company1# company1* company12! company123! company123!@#
  company123# company1234! company12345! company123@ company12@ company1? company1@ company@1 company@12 company@123
  company@1234 company@12345 company_1 company_123 computer!1 computer!123 computer!@#123 computer#1 computer#123
  computer#1234 computer1! computer1# computer1* computer12! computer123! computer123!@# computer123# computer1234!
  computer12345! computer123@ computer12@ computer1? computer1@ computer@1 computer@12 computer@123 computer@1234
  computer@12345 computer_1 computer_123 cowboys#1 dragon!1 dragon!123 dragon!@#123 dragon#1 dragon#123 dragon#1234
  dragon1! dragon1# dragon1* dragon12! dragon123! dragon123!@# dragon123# dragon1234! dragon12345! dragon123@
  dragon12@ dragon1? dragon1@ dragon@1 dragon@12 dragon@123 dragon@1234 dragon@12345 dragon_1 dragon_123 family#1
  film@123 football!1 football!123 football!@#123 football#1 football#123 football#1234 football1! football1#
  football1* football12! football123! football123!@# football123# football1234! football12345! football123@
  football12@ football1? football1@ football@1 football@12 football@123 football@1234 football@12345 football_1
  football_123 g00dpa$$w0rd hello!123 hello!@#123 hello#123 hello#1234 hello12! hello123! hello123!@# hello123#
  hello1234! hello12345! hello123@ hello12@ hello@12 hello@123 hello@1234 hello@12345 hello_123 hottie#1 iloveyou!1
  iloveyou!123 iloveyou!@#123 iloveyou#1 iloveyou#123 iloveyou#1234 iloveyou1! iloveyou1# iloveyou1* iloveyou12!
  iloveyou123! iloveyou123!@# iloveyou123# iloveyou1234! iloveyou12345! iloveyou123@ iloveyou12@ iloveyou1? iloveyou1@
  iloveyou@1 iloveyou@12 iloveyou@123 iloveyou@1234 iloveyou@12345 iloveyou_1 iloveyou_123 india@123 internet!1
  internet!123 internet!@#123 internet#1 internet#123 internet#1234 internet1! internet1# internet1* internet12!
  internet123! internet123!@# internet123# internet1234! internet12345! internet123@ internet12@ internet1? internet1@
  internet@1 internet@12 internet@123 internet@1234 internet@12345 internet_1 internet_123 jesusis#1 lakers#1
  letmein!1 letmein!123 letmein!@#123 letmein#1 letmein#123 letmein#1234 letmein1! letmein1# letmein1* letmein12!
  letmein123! letmein123!@# letmein123# letmein1234! letmein12345! letmein123@ letmein12@ letmein1? letmein1@
  letmein@1 letmein@12 letmein@123 letmein@1234 letmein@12345 letmein_1 letmein_123 login!123 login!@#123 login#123
  login#1234 login12! login123! login123!@# login123# login1234! login12345! login123@ login12@ login@12 login@123
  login@1234 login@12345 login_123 master!1 master!123 master!@#123 master#1 master#123 master#1234 master1! master1#
  master1* master12! master123! master123!@# master123# master1234! master12345! master123@ master12@ master1?
  master1@ master@1 master@12 master@123 master@1234 master@12345 master_1 master_123 mexico#1 monkey!1 monkey!123
  monkey!@#123 monkey#1 monkey#123 monkey#1234 monkey1! monkey1# monkey1* monkey12! monkey123! monkey123!@# monkey123#
  monkey1234! monkey12345! monkey123@ monkey12@ monkey1? monkey1@ monkey@1 monkey@12 monkey@123 monkey@1234
  monkey@12345 monkey_1 monkey_123 mustang5.0 myspace#1 myspace.1 myspace1! ncc-1701 p@$$w0rd p@55w0rd p@55word
  p@ssw0rd p@ssw0rd!1 p@ssw0rd!123 p@ssw0rd!@#123 p@ssw0rd#1 p@ssw0rd#123 p@ssw0rd#1234 p@ssw0rd1 p@ssw0rd1!
  p@ssw0rd1# p@ssw0rd1* p@ssw0rd12 p@ssw0rd12! p@ssw0rd123 p@ssw0rd123! p@ssw0rd123!@# p@ssw0rd123# p@ssw0rd1234
  p@ssw0rd1234! p@ssw0rd12345! p@ssw0rd123@ p@ssw0rd12@ p@ssw0rd1? p@ssw0rd1@ p@ssw0rd@1 p@ssw0rd@12 p@ssw0rd@123
  p@ssw0rd@1234 p@ssw0rd@12345 p@ssw0rd_1 p@ssw0rd_123 p@ssword!1 p@ssword!123 p@ssword!@#123 p@ssword#1 p@ssword#123
  p@ssword#1234 p@ssword1 p@ssword1! p@ssword1# p@ssword1* p@ssword12 p@ssword12! p@ssword123 p@ssword123!
  p@ssword123!@# p@ssword123# p@ssword1234 p@ssword1234! p@ssword12345! p@ssword123@ p@ssword12@ p@ssword1? p@ssword1@
  p@ssword@1 p@ssword@12 p@ssword@123 p@ssword@1234 p@ssword@12345 p@ssword_1 p@ssword_123 pa$$w0rd pa$$w0rd!1
  pa$$w0rd!123 pa$$w0rd!@#123 pa$$w0rd#1 pa$$w0rd#123 pa$$w0rd#1234 pa$$w0rd1 pa$$w0rd1! pa$$w0rd1# pa$$w0rd1*
  pa$$w0rd12 pa$$w0rd12! pa$$w0rd123 pa$$w0rd123! pa$$w0rd123!@# pa$$w0rd123# pa$$w0rd1234 pa$$w0rd1234!
  pa$$w0rd12345! pa$$w0rd123@ pa$$w0rd12@ pa$$w0rd1? pa$$w0rd1@ pa$$w0rd@1 pa$$w0rd@12 pa$$w0rd@123 pa$$w0rd@1234
  pa$$w0rd@12345 pa$$w0rd_1 pa$$w0rd_123 pa$$word!1 pa$$word!123 pa$$word!@#123 pa$$word#1 pa$$word#123 pa$$word#1234
  pa$$word1 pa$$word1! pa$$word1# pa$$word1* pa$$word12 pa$$word12! pa$$word123 pa$$word123! pa$$word123!@#
  pa$$word123# pa$$word1234 pa$$word1234! pa$$word12345! pa$$word123@ pa$$word12@ pa$$word1? pa$$word1@ pa$$word@1
  pa$$word@12 pa$$word@123 pa$$word@1234 pa$$word@12345 pa$$word_1 pa$$word_123 pass123! pass1234! pass@123 pass@1234
  pass@word1 pass_2011 passw0rd! passw0rd!1 passw0rd!123 passw0rd!@#123 passw0rd#1 passw0rd#123 passw0rd#1234
  passw0rd1! passw0rd1# passw0rd1* passw0rd12! passw0rd123! passw0rd123!@# passw0rd123# passw0rd1234! passw0rd12345!
  passw0rd123@ passw0rd12@ passw0rd1? passw0rd1@ passw0rd@1 passw0rd@12 passw0rd@123 passw0rd@1234 passw0rd@12345
  passw0rd_1 passw0rd_123 password!1 password!123 password!@#123 password#1 password#123 password#1234 password-1
  password.1 password1! password1# password1* password1. password12! password123! password123!@# password123#
  password1234! password12345! password123@ password12@ password1? password1@ password@1 password@12 password@123
  password@1234 password@12345 password_1 password_123 princess!1 princess!123 princess!@#123 princess#1 princess#123
  princess#1234 princess1! princess1# princess1* princess12! princess123! princess123!@# princess123# princess1234!
  princess12345! princess123@ princess12@ princess1? princess1@ princess@1 princess@12 princess@123 princess@1234
  princess@12345 princess_1 princess_123 q1w2e3r4! qwer!234 qwer1234! qwer@1234 qwerty!1 qwerty!123 qwerty!@#123
  qwerty#1 qwerty#123 qwerty#1234 qwerty1! qwerty1# qwerty1* qwerty12! qwerty123! qwerty123!@# qwerty123# qwerty1234!
  qwerty12345! qwerty123@ qwerty12@ qwerty1? qwerty1@ qwerty@1 qwerty@12 qwerty@123 qwerty@1234 qwerty@12345 qwerty_1
  qwerty_123 raiders#1 secret!1 secret!123 secret!@#123 secret#1 secret#123 secret#1234 secret1! secret1# secret1*
  secret12! secret123! secret123!@# secret123# secret1234! secret12345! secret123@ secret12@ secret1? secret1@
  secret@1 secret@12 secret@123 secret@1234 secret@12345 secret_1 secret_123 shorty#1 smile0_0 soccer#1 spring!1
  spring!123 spring!@#123 spring#1 spring#123 spring#1234 spring1! spring1# spring1* spring12! spring123! spring123!@#
  spring123# spring1234! spring12345! spring123@ spring12@ spring1? spring1@ spring@1 spring@12 spring@123 spring@1234
  spring@12345 spring_1 spring_123 steelers#1 summer!1 summer!123 summer!@#123 summer#1 summer#123 summer#1234
  summer1! summer1# summer1* summer12! summer123! summer123!@# summer123# summer1234! summer12345! summer123@
  summer12@ summer1? summer1@ summer@1 summer@12 summer@123 summer@1234 summer@12345 summer_1 summer_123 sunshine!1
  sunshine!123 sunshine!@#123 sunshine#1 sunshine#123 sunshine#1234 sunshine1! sunshine1# sunshine1* sunshine12!
  sunshine123! sunshine123!@# sunshine123# sunshine1234! sunshine12345! sunshine123@ sunshine12@ sunshine1? sunshine1@
  sunshine@1 sunshine@12 sunshine@123 sunshine@1234 sunshine@12345 sunshine_1 sunshine_123 superman!1 superman!123
  superman!@#123 superman#1 superman#123 superman#1234 superman1! superman1# superman1* superman12! superman123!
  superman123!@# superman123# superman1234! superman12345! superman123@ superman12@ superman1? superman1@ superman@1
  superman@12 superman@123 superman@1234 superman@12345 superman_1 superman_123 test!123 test!@#123 test#123 test#1234
  test123! test123!@# test123# test1234! test12345! test123@ test@123 test@1234 test@12345 test_123 user!123
  user!@#123 user#123 user#1234 user123! user123!@# user123# user1234! user12345! user123@ user@123 user@1234
  user@12345 user_123 welcome!1 welcome!123 welcome!@#123 welcome#1 welcome#123 welcome#1234 welcome1! welcome1#
  welcome1* welcome12! welcome123! welcome123!@# welcome123# welcome1234! welcome12345! welcome123@ welcome12@
  welcome1? welcome1@ welcome@1 welcome@12 welcome@123 welcome@1234 welcome@12345 welcome_1 welcome_123 winter!1
  winter!123 winter!@#123 winter#1 winter#123 winter#1234 winter1! winter1# winter1* winter12! winter123! winter123!@#
  winter123# winter1234! winter12345! winter123@ winter12@ winter1? winter1@ winter@1 winter@12 winter@123 winter@1234
  winter@12345 winter_1 winter_123 yahoo.com1 zaq!2wsx zaq1@wsx zaq1zaq! zxcv1234!
  `
    .trim()
    .split(/\s+/),
);
