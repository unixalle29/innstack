{{- define "backend.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" -}}
{{- end -}}

{{- define "backend.image" -}}
{{- $tag := .Values.global.imageTag | default .Values.imageTag -}}
{{- printf "%s/%s/%s:%s" .Values.global.imageRegistry .Values.global.imageProject .Values.imageName $tag -}}
{{- end -}}

{{- define "backend.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version }}
{{- end -}}
