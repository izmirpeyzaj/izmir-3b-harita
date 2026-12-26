// "İzmir'e soruyoruz" soruları: her biri üç gün durur, sonra sıradaki gelir. Yeni soru yalnız sona eklenir; yayımlanmış sorunun yeri ya da şıkları
// değişirse eski oylar yanlış şıkka bağlanır. Şıklar en çok 14 harf. Siyaset, din, sağlık, köken, takım ve marka sorulmaz.
'use strict';
const s = (tr, en, a, ae, b, be) => ({ soru: { tr, en }, siklar: [{ tr: a, en: ae }, { tr: b, en: be }] });
module.exports = [
  s('Boyoz nasıl yenir?', 'How do you eat your boyoz?', 'Yumurtalı', 'With egg', 'Yumurtasız', 'Without'),
  s('Gün batımı nereden izlenir?', 'Best side for the sunset?', 'Kordon', 'Kordon', 'Karşıyaka', 'Karşıyaka'),
  s('Vapurda nerede oturulur?', 'Where do you sit on the ferry?', 'Dışarıda', 'Outside', 'İçeride', 'Inside'),
  s('Gevreğin yanına ne gider?', 'What goes with a gevrek?', 'Çay', 'Tea', 'Ayran', 'Ayran'),
  s('Karşıya neyle geçilir?', 'How do you cross the bay?', 'Vapur', 'Ferry', 'İZBAN', 'İZBAN train'),
  s('Hafta sonu nereye?', 'Where to this weekend?', 'Denize', 'The sea', 'Dağa', 'The hills'),
  s('İzmir en çok ne zaman güzel?', 'When is İzmir at its best?', 'Baharda', 'In spring', 'Yazın', 'In summer'),
  s('Yaz akşamını ne kurtarır?', 'What saves a summer evening?', 'İmbat', 'Sea breeze', 'Dondurma', 'Ice cream'),
  s('Çiğdem nerede çitlenir?', 'Where to crack sunflower seeds?', 'Kordon\'da', 'On the Kordon', 'Balkonda', 'On the balcony'),
  s('Kumru nasıl olur?', 'How do you like your kumru?', 'Bol malzemeli', 'Loaded', 'Sade', 'Plain'),
  s('Kemeraltı\'na nasıl girilir?', 'How do you explore Kemeraltı?', 'Listeyle', 'With a list', 'Kaybolmaya', 'To get lost'),
  // Soru, dönem numarasının liste uzunluğuna bölümünden kalanla seçilir (yoklama.js). Liste bir kez baştan sona dönmüşse sona soru eklemek
  // o gün açık olan soruyu değiştirir; o durumda açık sorunun oyları yönetim panelinden sıfırlanmalı.
  s('Kahvaltıda hangisi olmazsa olmaz?', 'Which one must be on the breakfast table?', 'Gevrek', 'Gevrek', 'Boyoz', 'Boyoz'),
  s('Pazara ne zaman gidilir?', 'When do you go to the street market?', 'Sabah erken', 'Early morning', 'Akşamüstü', 'Late afternoon'),
  s('Mahallede en çok ne özlenir?', 'What do you miss most in the neighbourhood?', 'Bakkal', 'The grocer', 'Fırın', 'The bakery'),
  s('Sokakta en çok ne oynanırdı?', 'What did kids play most in the street?', 'Top', 'Football', 'Saklambaç', 'Hide and seek'),
  s('Yazın nereye kaçılır?', 'Where do you escape to in summer?', 'Çeşme', 'Çeşme', 'Foça', 'Foça'),
  s('Çay nerede içilir?', 'Where do you take your tea?', 'Kordon\'da', 'On the Kordon', 'Mahallede', 'Near home')
];
