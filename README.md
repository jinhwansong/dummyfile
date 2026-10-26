# 빈파일

원하는 정확한 용량의 PDF·PNG·JPG·MP4·TXT를 만드는 정적 웹 도구입니다. 브라우저에서 생성하며 계정, AI 호출, 외부 라이브러리, 사용자 파일 업로드가 없습니다.

## 실행

`dist/`를 정적 HTTP 서버 또는 정적 호스팅에 올리세요. 개발 서버 예: `python -m http.server 8000 --directory dist`. JavaScript 모듈을 사용하므로 `index.html`을 file://로 직접 여는 방식은 지원하지 않습니다. 배포 구성은 `.openai/hosting.json`에 있습니다.

## 범위

- 십진 단위 B·KB·MB·GB. 최대 5GB, 각 형식의 최소 크기는 화면에서 안내합니다.
- 일반 다운로드 최대 128MB. 초과 시 HTTPS에서 File System Access API를 지원하는 브라우저와 저장 권한이 필요합니다. 파일은 약 1MiB씩 나눠 씁니다.
- PDF: 한 페이지짜리 문서와 길이를 명시한 추가 데이터 스트림.
- PNG: 640x400 원본을 유지하고 CRC를 계산한 private ancillary chunk 추가.
- JPG: 640x400 원본을 유지하고 COM 세그먼트 추가.
- MP4: 자체 제작 H.264 640x360 무음 약 1.85초 영상. free box를 추가합니다.
- TXT: ASCII 문장 반복 또는 무작위 ASCII 텍스트.

본문·그림·영상은 고정되어 있습니다. 부가 데이터만 반복/무작위로 바뀝니다. 최적화·재인코딩·이미지 재저장 과정에서 추가 데이터가 제거될 수 있으므로 장시간 영상이나 복잡한 문서의 처리 부하 재현 용도로 쓰지 마세요.

## 검증

Node.js 22 이상에서 `node --test tests/core.test.mjs`. 테스트는 입력과 소수 바이트, 파일명, 청크 경계, 취소와 쓰기 실패, PDF xref, PNG CRC, JPG COM, MP4 free box를 검사합니다.

표준 참고: [PNG](https://www.w3.org/TR/png-3/), [JPEG](https://www.w3.org/Graphics/JPEG/itu-t81.pdf), [MP4 free space](https://developer.apple.com/documentation/quicktime-file-format/skip_atom), [파일 저장 API](https://developer.mozilla.org/en-US/docs/Web/API/Window/showSaveFilePicker).

파일을 무제한 서버에 보관하는 서비스는 포함하지 않습니다. 실제 5GB 디스크 저장 및 모든 브라우저·업로드 서비스와의 호환성은 별도로 확인해야 합니다.
